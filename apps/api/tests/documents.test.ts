import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it } from "node:test";
import { createApp } from "../src/app";
import type { AuthService } from "../src/modules/auth/auth.service";
import type {
  DocumentRow,
  DocumentsRepository,
  NewDocumentRow,
} from "../src/modules/documents/documents.repository";
import type { ListDocumentsQuery } from "../src/modules/documents/documents.schema";
import { createDocumentsService } from "../src/modules/documents/documents.service";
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

function createMockSupabaseDocumentsRepository() {
  const rows = new Map<string, DocumentRow>();
  const storageObjects = new Map<string, Buffer>();
  let failNextInsert = false;
  let failNextStorageDelete = false;

  const repository: DocumentsRepository = {
    async uploadFile(storagePath, buffer) {
      storageObjects.set(storagePath, Buffer.from(buffer));
    },

    async removeFiles(storagePaths) {
      if (failNextStorageDelete) {
        failNextStorageDelete = false;
        throw new AppError(
          502,
          "STORAGE_DELETE_FAILED",
          "Failed to delete document file from storage.",
        );
      }
      for (const path of storagePaths) {
        storageObjects.delete(path);
      }
    },

    async createSignedUrl(storagePath, expiresInSeconds) {
      return `https://example.supabase.co/storage/v1/object/sign/documents/${storagePath}?token=mock&expiresIn=${expiresInSeconds}`;
    },

    async insertDocument(row: NewDocumentRow) {
      if (failNextInsert) {
        failNextInsert = false;
        throw new AppError(500, "DATABASE_ERROR", "Failed to save document metadata.");
      }

      const now = new Date().toISOString();
      const created: DocumentRow = {
        ...row,
        page_count: null,
        requires_ocr: false,
        ocr_required_pages: 0,
        processing_error: null,
        processed_at: null,
        uploaded_at: now,
        updated_at: now,
      };
      rows.set(created.id, created);
      return created;
    },

    async listByUser(userId: string, query: ListDocumentsQuery) {
      const search = query.search?.toLowerCase();
      const list = Array.from(rows.values()).filter((doc) => {
        if (doc.user_id !== userId) return false;
        if (!search) return true;
        return doc.name.toLowerCase().includes(search);
      });

      const dir = query.sortDir === "asc" ? 1 : -1;
      list.sort((a, b) => {
        if (query.sortBy === "sizeBytes") {
          return (a.size_bytes - b.size_bytes) * dir;
        }
        if (query.sortBy === "uploadedAt") {
          return (
            (new Date(a.uploaded_at).getTime() -
              new Date(b.uploaded_at).getTime()) *
            dir
          );
        }
        return a[query.sortBy].localeCompare(b[query.sortBy]) * dir;
      });
      return list;
    },

    async findById(documentId: string) {
      return rows.get(documentId) ?? null;
    },

    async updateName(documentId, userId, name, updatedAt) {
      const existing = rows.get(documentId);
      if (!existing || existing.user_id !== userId) return null;
      const updated: DocumentRow = { ...existing, name, updated_at: updatedAt };
      rows.set(documentId, updated);
      return updated;
    },

    async deleteById(documentId, userId) {
      const existing = rows.get(documentId);
      if (existing && existing.user_id === userId) {
        rows.delete(documentId);
      }
    },

    async deleteByIds(documentIds, userId) {
      for (const id of documentIds) {
        const existing = rows.get(id);
        if (existing && existing.user_id === userId) {
          rows.delete(id);
        }
      }
    },
  };

  return {
    repository,
    rows,
    storageObjects,
    reset() {
      rows.clear();
      storageObjects.clear();
      failNextInsert = false;
      failNextStorageDelete = false;
    },
    setFailNextInsert(value: boolean) {
      failNextInsert = value;
    },
    setFailNextStorageDelete(value: boolean) {
      failNextStorageDelete = value;
    },
  };
}

const mockRepo = createMockSupabaseDocumentsRepository();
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

describe("Supabase Documents API integration", () => {
  before(async () => {
    const docsService = createDocumentsService({
      repository: mockRepo.repository,
      maxFileSizeBytes: 1024,
      signedUrlTtlSeconds: 60,
    });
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
    mockRepo.reset();
  });

  it("rejects unauthenticated requests across all document endpoints", async () => {
    const uploadRes = await uploadRequest([
      { name: "report.pdf", type: "application/pdf", content: "%PDF-1.4\nhello" },
    ]);
    assert.equal(uploadRes.status, 401);

    const listRes = await jsonRequest("/api/documents");
    assert.equal(listRes.status, 401);

    const urlRes = await jsonRequest(`/api/documents/${USER_A.id}/url`);
    assert.equal(urlRes.status, 401);

    const delRes = await jsonRequest(`/api/documents/${USER_A.id}`, {
      method: "DELETE",
    });
    assert.equal(delRes.status, 401);
  });

  it("validates PDF type, magic header, empty files, and cleans up orphaned storage files on DB failure", async () => {
    const wrongType = await uploadRequest(
      [{ name: "notes.txt", type: "text/plain", content: "plain text" }],
      TOKEN_A,
    );
    assert.equal(wrongType.status, 400);
    assert.equal(wrongType.body.error?.code, "INVALID_FILE_TYPE");

    const spoofedPdf = await uploadRequest(
      [{ name: "fake.pdf", type: "application/pdf", content: "not pdf" }],
      TOKEN_A,
    );
    assert.equal(spoofedPdf.status, 400);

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

    // Simulate metadata DB failure after storage upload succeeds
    mockRepo.setFailNextInsert(true);
    const failedUpload = await uploadRequest(
      [
        {
          name: "orphan-test.pdf",
          type: "application/pdf",
          content: "%PDF-1.4\nhello",
        },
      ],
      TOKEN_A,
    );
    assert.equal(failedUpload.status, 500);
    assert.equal(mockRepo.storageObjects.size, 0);
    assert.equal(mockRepo.rows.size, 0);
  });

  it("supports upload, user-scoped paths, signed URL, rename, delete, and cross-user isolation", async () => {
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
    const docsA = uploadA.body.data?.documents as Array<{ id: string; name: string }>;
    assert.equal(docsA.length, 1);
    const docId = docsA[0].id;

    const storedRow = mockRepo.rows.get(docId);
    assert.ok(storedRow);
    assert.ok(storedRow.storage_path.startsWith(`users/${USER_A.id}/documents/${docId}/`));
    assert.equal(mockRepo.storageObjects.size, 1);

    // Cross-user isolation checks
    const listB = await jsonRequest("/api/documents", { token: TOKEN_B });
    assert.equal((listB.body.data?.documents as unknown[]).length, 0);

    const urlB = await jsonRequest(`/api/documents/${docId}/url`, { token: TOKEN_B });
    assert.equal(urlB.status, 403);

    const renameB = await jsonRequest(`/api/documents/${docId}`, {
      method: "PATCH",
      token: TOKEN_B,
      body: { name: "stolen.pdf" },
    });
    assert.equal(renameB.status, 403);

    const delB = await jsonRequest(`/api/documents/${docId}`, {
      method: "DELETE",
      token: TOKEN_B,
    });
    assert.equal(delB.status, 403);

    // Signed URL generation for owner
    const urlA = await jsonRequest(`/api/documents/${docId}/url`, { token: TOKEN_A });
    assert.equal(urlA.status, 200);
    assert.equal(urlA.body.data?.expiresIn, 60);
    assert.ok(
      String(urlA.body.data?.url).includes(storedRow.storage_path),
    );

    // Rename
    const renameA = await jsonRequest(`/api/documents/${docId}`, {
      method: "PATCH",
      token: TOKEN_A,
      body: { name: "Q3-Report-Final" },
    });
    assert.equal(renameA.status, 200);
    assert.equal((renameA.body.data?.document as { name: string }).name, "Q3-Report-Final.pdf");

    // Storage delete failure preserves metadata instead of leaving orphan
    mockRepo.setFailNextStorageDelete(true);
    const failedDel = await jsonRequest(`/api/documents/${docId}`, {
      method: "DELETE",
      token: TOKEN_A,
    });
    assert.equal(failedDel.status, 502);
    assert.equal(mockRepo.rows.size, 1);

    // Successful delete cleans both storage and metadata
    const delA = await jsonRequest(`/api/documents/${docId}`, {
      method: "DELETE",
      token: TOKEN_A,
    });
    assert.equal(delA.status, 200);
    assert.equal(mockRepo.storageObjects.size, 0);
    assert.equal(mockRepo.rows.size, 0);
  });
});
