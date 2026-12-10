import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";
import { createApp } from "../src/app";
import type { AuthService } from "../src/modules/auth/auth.service";
import type { DocumentRow } from "../src/modules/documents/documents.repository";
import type {
  DocumentPageRow,
  ProcessingRepository,
  SaveProcessedResultInput,
} from "../src/modules/processing/processing.repository";
import { createProcessingService } from "../src/modules/processing/processing.service";
import { extractPdfFromFile } from "../src/services/pdf/pdfExtractor";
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

/**
 * Generates a valid multi-page PDF with exact byte-offset xref table.
 * Each entry in `pages` can contain text (drawn with Helvetica) or a 1x1 image XObject (for scanned/image-only pages).
 */
function buildPdfBuffer(
  pages: Array<{ text?: string; imageOnly?: boolean }>,
): Buffer {
  const objects: string[] = [];
  const pageObjectIds: number[] = [];

  // 1: Catalog, 2: Pages, 3: Helvetica Font, 4: 1x1 Image XObject
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push(""); // placeholder for 2: Pages
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  );
  objects.push(
    "4 0 obj\n<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8 /Length 1 >>\nstream\n\x00\nendstream\nendobj\n",
  );

  let nextId = 5;
  for (const pageSpec of pages) {
    const pageId = nextId++;
    const contentId = nextId++;
    pageObjectIds.push(pageId);

    const stream = pageSpec.imageOnly
      ? "q 100 0 0 100 72 600 cm /Im1 Do Q"
      : `BT /F1 12 Tf 72 720 Td (${(pageSpec.text ?? "").replace(/[()\\]/g, "\\$&")}) Tj ET`;

    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> /XObject << /Im1 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream\nendobj\n`,
    );
  }

  const kids = pageObjectIds.map((id) => `${id} 0 R`).join(" ");
  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${pageObjectIds.length} >>\nendobj\n`;

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += obj;
  }

  const xrefStart = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(pdf, "latin1");
}

function createMockProcessingRepository() {
  const docs = new Map<string, DocumentRow>();
  const pagesByDoc = new Map<string, DocumentPageRow[]>();
  const filesByStoragePath = new Map<string, Buffer>();

  const repository: ProcessingRepository = {
    async findDocumentById(documentId) {
      return docs.get(documentId) ?? null;
    },

    async markProcessing(documentId, userId) {
      const existing = docs.get(documentId);
      if (!existing || existing.user_id !== userId || existing.status === "processing") {
        return null;
      }
      const updated: DocumentRow = {
        ...existing,
        status: "processing",
        processing_error: null,
        updated_at: new Date().toISOString(),
      };
      docs.set(documentId, updated);
      return updated;
    },

    async saveProcessedResult(
      documentId,
      userId,
      input: SaveProcessedResultInput,
    ) {
      const existing = docs.get(documentId);
      if (!existing || existing.user_id !== userId) {
        throw new AppError(404, "DOCUMENT_NOT_FOUND", "Document not found.");
      }

      const now = new Date().toISOString();
      const pageRows: DocumentPageRow[] = input.pages.map((p) => ({
        id: randomUUID(),
        document_id: documentId,
        user_id: userId,
        page_number: p.pageNumber,
        content: p.content,
        char_count: p.charCount,
        requires_ocr: p.requiresOcr,
        created_at: now,
      }));
      pagesByDoc.set(documentId, pageRows);

      const updated: DocumentRow = {
        ...existing,
        status: input.status,
        page_count: input.pageCount,
        requires_ocr: input.requiresOcr,
        ocr_required_pages: input.ocrRequiredPages,
        processing_error: input.processingError,
        processed_at: now,
        updated_at: now,
      };
      docs.set(documentId, updated);
      return updated;
    },

    async markFailed(documentId, userId, errorMessage) {
      const existing = docs.get(documentId);
      if (!existing || existing.user_id !== userId) return null;
      const updated: DocumentRow = {
        ...existing,
        status: "failed",
        processing_error: errorMessage,
        updated_at: new Date().toISOString(),
      };
      docs.set(documentId, updated);
      return updated;
    },

    async getDocumentPages(documentId, userId) {
      const existing = docs.get(documentId);
      if (!existing || existing.user_id !== userId) return [];
      return pagesByDoc.get(documentId) ?? [];
    },

    async createSignedUrl(storagePath) {
      return `mock://${storagePath}`;
    },
  };

  return {
    repository,
    docs,
    pagesByDoc,
    filesByStoragePath,
    seedDocument(userId: string, fileBuffer: Buffer, name = "test.pdf"): DocumentRow {
      const id = randomUUID();
      const storagePath = `users/${userId}/documents/${id}/${randomUUID()}.pdf`;
      const now = new Date().toISOString();
      const row: DocumentRow = {
        id,
        user_id: userId,
        name,
        mime_type: "application/pdf",
        size_bytes: fileBuffer.length,
        storage_path: storagePath,
        status: "uploaded",
        version: 1,
        page_count: null,
        requires_ocr: false,
        ocr_required_pages: 0,
        processing_error: null,
        processed_at: null,
        uploaded_at: now,
        updated_at: now,
      };
      docs.set(id, row);
      filesByStoragePath.set(storagePath, fileBuffer);
      return row;
    },
    reset() {
      docs.clear();
      pagesByDoc.clear();
      filesByStoragePath.clear();
    },
  };
}

const mockRepo = createMockProcessingRepository();
const procService = createProcessingService({
  repository: mockRepo.repository,
  extractPdf: async (signedUrl) => {
    const storagePath = signedUrl.replace(/^mock:\/\//, "");
    const buffer = mockRepo.filesByStoragePath.get(storagePath);
    if (!buffer) {
      throw new AppError(502, "STORAGE_DOWNLOAD_FAILED", "Missing mock file.");
    }
    const tempFile = path.join(os.tmpdir(), `doculens-test-${randomUUID()}.pdf`);
    await fs.promises.writeFile(tempFile, buffer);
    try {
      return await extractPdfFromFile(tempFile);
    } finally {
      await fs.promises.unlink(tempFile).catch(() => undefined);
    }
  },
});

let server: Server;
let baseUrl: string;

async function jsonRequest(
  reqPath: string,
  options: { method?: string; token?: string } = {},
) {
  const headers: Record<string, string> = {};
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const res = await fetch(`${baseUrl}${reqPath}`, {
    method: options.method ?? "GET",
    headers,
  });
  const body = (await res.json()) as {
    success: boolean;
    message?: string;
    data?: Record<string, unknown>;
    error?: { code: string; message: string };
  };
  return { status: res.status, body };
}

describe("PDF Processing & Extraction API", () => {
  before(async () => {
    const app = createApp({
      authService: mockAuthService,
      processingService: procService,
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

  it("extracts multi-page PDF text preserving page boundaries and supports retry", async () => {
    const pdfBuffer = buildPdfBuffer([
      { text: "Page one revenue summary" },
      { text: "Page two risk disclosures" },
    ]);
    const doc = mockRepo.seedDocument(USER_A.id, pdfBuffer, "multi-page.pdf");

    const triggerRes = await jsonRequest(`/api/documents/${doc.id}/process`, {
      method: "POST",
      token: TOKEN_A,
    });
    assert.equal(triggerRes.status, 202);
    assert.equal(
      (triggerRes.body.data?.document as { status: string }).status,
      "processing",
    );

    await procService.waitForProcessing(doc.id);

    const contentRes = await jsonRequest(`/api/documents/${doc.id}/content`, {
      token: TOKEN_A,
    });
    assert.equal(contentRes.status, 200);

    const fetchedDoc = contentRes.body.data?.document as {
      status: string;
      pageCount: number;
      requiresOcr: boolean;
    };
    const pages = contentRes.body.data?.pages as Array<{
      pageNumber: number;
      content: string;
      charCount: number;
      requiresOcr: boolean;
    }>;

    assert.equal(fetchedDoc.status, "processed");
    assert.equal(fetchedDoc.pageCount, 2);
    assert.equal(fetchedDoc.requiresOcr, false);
    assert.equal(pages.length, 2);
    assert.equal(pages[0].pageNumber, 1);
    assert.match(pages[0].content, /Page one revenue summary/);
    assert.equal(pages[1].pageNumber, 2);
    assert.match(pages[1].content, /Page two risk disclosures/);

    // Retrying processing should remain idempotent (no duplicate pages)
    const retryRes = await jsonRequest(`/api/documents/${doc.id}/process`, {
      method: "POST",
      token: TOKEN_A,
    });
    assert.equal(retryRes.status, 202);
    await procService.waitForProcessing(doc.id);

    const retryContent = await jsonRequest(`/api/documents/${doc.id}/content`, {
      token: TOKEN_A,
    });
    assert.equal((retryContent.body.data?.pages as unknown[]).length, 2);
  });

  it("flags scanned/image-only PDFs as requiring OCR and fails rather than reporting silent success", async () => {
    const scannedPdf = buildPdfBuffer([{ imageOnly: true }, { imageOnly: true }]);
    const doc = mockRepo.seedDocument(USER_A.id, scannedPdf, "scanned.pdf");

    const triggerRes = await jsonRequest(`/api/documents/${doc.id}/process`, {
      method: "POST",
      token: TOKEN_A,
    });
    assert.equal(triggerRes.status, 202);
    await procService.waitForProcessing(doc.id);

    const contentRes = await jsonRequest(`/api/documents/${doc.id}/content`, {
      token: TOKEN_A,
    });
    const fetchedDoc = contentRes.body.data?.document as {
      status: string;
      requiresOcr: boolean;
      ocrRequiredPages: number;
      processingError: string | null;
    };
    const pages = contentRes.body.data?.pages as Array<{
      pageNumber: number;
      requiresOcr: boolean;
    }>;

    assert.equal(fetchedDoc.status, "failed");
    assert.equal(fetchedDoc.requiresOcr, true);
    assert.equal(fetchedDoc.ocrRequiredPages, 2);
    assert.match(fetchedDoc.processingError ?? "", /OCR/i);
    assert.equal(pages.length, 2);
    assert.equal(pages[0].requiresOcr, true);
    assert.equal(pages[1].requiresOcr, true);
  });

  it("handles mixed text + image-only pages, empty PDFs, and corrupted files", async () => {
    const mixedPdf = buildPdfBuffer([
      { text: "Extractable executive summary" },
      { imageOnly: true },
    ]);
    const mixedDoc = mockRepo.seedDocument(USER_A.id, mixedPdf, "mixed.pdf");
    await jsonRequest(`/api/documents/${mixedDoc.id}/process`, {
      method: "POST",
      token: TOKEN_A,
    });
    await procService.waitForProcessing(mixedDoc.id);

    const mixedContent = await jsonRequest(`/api/documents/${mixedDoc.id}/content`, {
      token: TOKEN_A,
    });
    const mixedMeta = mixedContent.body.data?.document as {
      status: string;
      requiresOcr: boolean;
      ocrRequiredPages: number;
    };
    const mixedPages = mixedContent.body.data?.pages as Array<{
      pageNumber: number;
      requiresOcr: boolean;
    }>;
    assert.equal(mixedMeta.status, "processed");
    assert.equal(mixedMeta.requiresOcr, true);
    assert.equal(mixedMeta.ocrRequiredPages, 1);
    assert.equal(mixedPages[0].requiresOcr, false);
    assert.equal(mixedPages[1].requiresOcr, true);

    // Empty PDF file
    const emptyDoc = mockRepo.seedDocument(USER_A.id, Buffer.alloc(0), "empty.pdf");
    await jsonRequest(`/api/documents/${emptyDoc.id}/process`, {
      method: "POST",
      token: TOKEN_A,
    });
    await procService.waitForProcessing(emptyDoc.id);
    const emptyContent = await jsonRequest(`/api/documents/${emptyDoc.id}/content`, {
      token: TOKEN_A,
    });
    assert.equal(
      (emptyContent.body.data?.document as { status: string }).status,
      "failed",
    );

    // Corrupted PDF file
    const corruptDoc = mockRepo.seedDocument(
      USER_A.id,
      Buffer.from("%PDF-1.4\ncorrupted-garbage-bytes", "utf8"),
      "corrupt.pdf",
    );
    await jsonRequest(`/api/documents/${corruptDoc.id}/process`, {
      method: "POST",
      token: TOKEN_A,
    });
    await procService.waitForProcessing(corruptDoc.id);
    const corruptContent = await jsonRequest(`/api/documents/${corruptDoc.id}/content`, {
      token: TOKEN_A,
    });
    const corruptMeta = corruptContent.body.data?.document as {
      status: string;
      processingError: string | null;
    };
    assert.equal(corruptMeta.status, "failed");
    assert.match(corruptMeta.processingError ?? "", /corrupted|malformed/i);
  });

  it("enforces authentication and cross-user access restrictions", async () => {
    const pdfBuffer = buildPdfBuffer([{ text: "Confidential A" }]);
    const docA = mockRepo.seedDocument(USER_A.id, pdfBuffer, "secret.pdf");

    const unauthTrigger = await jsonRequest(`/api/documents/${docA.id}/process`, {
      method: "POST",
    });
    assert.equal(unauthTrigger.status, 401);

    const unauthContent = await jsonRequest(`/api/documents/${docA.id}/content`);
    assert.equal(unauthContent.status, 401);

    const forbiddenTrigger = await jsonRequest(`/api/documents/${docA.id}/process`, {
      method: "POST",
      token: TOKEN_B,
    });
    assert.equal(forbiddenTrigger.status, 403);

    const forbiddenContent = await jsonRequest(`/api/documents/${docA.id}/content`, {
      token: TOKEN_B,
    });
    assert.equal(forbiddenContent.status, 403);
  });
});
