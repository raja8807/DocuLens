import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it } from "node:test";
import { createApp } from "../src/app";
import type { AuthService } from "../src/modules/auth/auth.service";
import {
  createDocumentsService,
  getMockStorageCount,
  resetMockDocumentStore,
} from "../src/modules/documents/documents.service";
import { AppError } from "../src/utils/errors";

const USER_A = { id: "11111111-1111-4111-8111-111111111111", email: "a@example.com" };
const USER_B = { id: "22222222-2222-4222-8222-222222222222", email: "b@example.com" };
const TOKEN_A = "token-user-a";
const TOKEN_B = "token-user-b";

const mockAuthService = {
  async verifyAccessToken(token: string) {
    if (token === TOKEN_A) return USER_A;
    if (token === TOKEN_B) return USER_B;
    throw new AppError(401, "UNAUTHORIZED", "Invalid or expired access token.");
  },
} as unknown as AuthService;

let server: Server;
let baseUrl: string;

async function jsonRequest(
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const body = (await res.json()) as {
    success: boolean;
    message?: string;
    data?: Record<string, unknown>;
    error?: { code: string; message: string };
  };

  return { status: res.status, body };
}

async function uploadRequest(
  files: Array<{ field?: string; name: string; type: string; content: Buffer | string }>,
  token?: string,
) {
  const form = new FormData();
  for (const item of files) {
    const bytes =
      typeof item.content === "string"
        ? Buffer.from(item.content, "utf8")
        : item.content;
    const blob = new Blob([new Uint8Array(bytes)], { type: item.type });
    form.append(item.field ?? "files", blob, item.name);
  }

  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}/api/documents/upload`, {
    method: "POST",
    headers,
    body: form,
  });

  const body = (await res.json()) as {
    success: boolean;
    message?: string;
    data?: Record<string, unknown>;
    error?: { code: string; message: string };
  };

  return { status: res.status, body };
}

describe("Documents API integration", () => {
  before(async () => {
    const docsService = createDocumentsService(1024);
    const app = createApp({
      authService: mockAuthService,
      documentsService: docsService,
      maxUploadFileSizeBytes: 1024,
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  beforeEach(() => {
    resetMockDocumentStore();
  });

  it("rejects unauthenticated requests across all document endpoints", async () => {
    const uploadRes = await uploadRequest([
      { name: "report.pdf", type: "application/pdf", content: "%PDF-1.4\nhello" },
    ]);
    assert.equal(uploadRes.status, 401);

    const listRes = await jsonRequest("/api/documents");
    assert.equal(listRes.status, 401);

    const getRes = await jsonRequest(`/api/documents/${USER_A.id}`);
    assert.equal(getRes.status, 401);

    const patchRes = await jsonRequest(`/api/documents/${USER_A.id}`, {
      method: "PATCH",
      body: { name: "renamed.pdf" },
    });
    assert.equal(patchRes.status, 401);

    const delRes = await jsonRequest(`/api/documents/${USER_A.id}`, {
      method: "DELETE",
    });
    assert.equal(delRes.status, 401);
  });

  it("validates PDF file type, magic header, empty files, and max size", async () => {
    const emptyForm = await uploadRequest([], TOKEN_A);
    assert.equal(emptyForm.status, 400);
    assert.equal(emptyForm.body.error?.code, "NO_FILE_PROVIDED");

    const wrongType = await uploadRequest(
      [{ name: "notes.txt", type: "text/plain", content: "plain text" }],
      TOKEN_A,
    );
    assert.equal(wrongType.status, 400);
    assert.equal(wrongType.body.error?.code, "INVALID_FILE_TYPE");

    const spoofedPdf = await uploadRequest(
      [{ name: "fake.pdf", type: "application/pdf", content: "not actually pdf" }],
      TOKEN_A,
    );
    assert.equal(spoofedPdf.status, 400);
    assert.equal(spoofedPdf.body.error?.code, "INVALID_FILE_TYPE");

    const emptyPdf = await uploadRequest(
      [{ name: "empty.pdf", type: "application/pdf", content: Buffer.alloc(0) }],
      TOKEN_A,
    );
    assert.equal(emptyPdf.status, 400);
    assert.equal(emptyPdf.body.error?.code, "EMPTY_FILE");

    const oversizedPdf = await uploadRequest(
      [
        {
          name: "large.pdf",
          type: "application/pdf",
          content: `%PDF-1.4\n${"a".repeat(2048)}`,
        },
      ],
      TOKEN_A,
    );
    assert.equal(oversizedPdf.status, 413);
    assert.equal(oversizedPdf.body.error?.code, "FILE_TOO_LARGE");
  });

  it("supports upload, list/search/sort, get, rename, delete, and enforces user ownership", async () => {
    const uploadA = await uploadRequest(
      [
        {
          field: "file",
          name: "Q3-Report.pdf",
          type: "application/pdf",
          content: "%PDF-1.4\nQ3 revenue summary",
        },
      ],
      TOKEN_A,
    );
    assert.equal(uploadA.status, 201);
    const docsA = uploadA.body.data?.documents as Array<{
      id: string;
      name: string;
      mimeType: string;
      status: string;
      sizeBytes: number;
    }>;
    assert.equal(docsA.length, 1);
    assert.equal(docsA[0].name, "Q3-Report.pdf");
    assert.equal(docsA[0].mimeType, "application/pdf");
    assert.equal(docsA[0].status, "uploaded");
    assert.equal(getMockStorageCount(), 1);

    const docId = docsA[0].id;

    // User B cannot see or access User A's document
    const listB = await jsonRequest("/api/documents", { token: TOKEN_B });
    assert.equal(listB.status, 200);
    assert.equal((listB.body.data?.documents as unknown[]).length, 0);

    const getB = await jsonRequest(`/api/documents/${docId}`, { token: TOKEN_B });
    assert.equal(getB.status, 403);
    assert.equal(getB.body.error?.code, "FORBIDDEN");

    const patchB = await jsonRequest(`/api/documents/${docId}`, {
      method: "PATCH",
      token: TOKEN_B,
      body: { name: "stolen.pdf" },
    });
    assert.equal(patchB.status, 403);

    const delB = await jsonRequest(`/api/documents/${docId}`, {
      method: "DELETE",
      token: TOKEN_B,
    });
    assert.equal(delB.status, 403);

    // User A CRUD operations
    const listA = await jsonRequest("/api/documents?search=Q3&sortBy=name&sortDir=asc", {
      token: TOKEN_A,
    });
    assert.equal(listA.status, 200);
    assert.equal((listA.body.data?.documents as unknown[]).length, 1);

    const getA = await jsonRequest(`/api/documents/${docId}`, { token: TOKEN_A });
    assert.equal(getA.status, 200);
    assert.equal((getA.body.data?.document as { id: string }).id, docId);

    const renameA = await jsonRequest(`/api/documents/${docId}`, {
      method: "PATCH",
      token: TOKEN_A,
      body: { name: "Q3-Report-Final" },
    });
    assert.equal(renameA.status, 200);
    assert.equal((renameA.body.data?.document as { name: string }).name, "Q3-Report-Final.pdf");

    const delA = await jsonRequest(`/api/documents/${docId}`, {
      method: "DELETE",
      token: TOKEN_A,
    });
    assert.equal(delA.status, 200);
    assert.equal(getMockStorageCount(), 0);

    const afterDel = await jsonRequest(`/api/documents/${docId}`, { token: TOKEN_A });
    assert.equal(afterDel.status, 404);
  });
});
