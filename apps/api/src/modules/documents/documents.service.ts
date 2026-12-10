import { randomUUID } from "node:crypto";
import path from "node:path";
import { AppError } from "../../utils/errors";
import type { ListDocumentsQuery } from "./documents.schema";

export type DocumentProcessingStatus =
  | "uploaded"
  | "processing"
  | "processed"
  | "failed"
  | "replacing";

export interface DocumentRecord {
  id: string;
  userId: string;
  name: string;
  mimeType: "application/pdf";
  sizeBytes: number;
  storageKey: string;
  status: DocumentProcessingStatus;
  version: number;
  uploadedAt: string;
  updatedAt: string;
}

export interface PublicDocument {
  id: string;
  name: string;
  mimeType: "application/pdf";
  sizeBytes: number;
  status: DocumentProcessingStatus;
  version: number;
  uploadedAt: string;
  updatedAt: string;
}

export interface UploadedFileInput {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export const MAX_PDF_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_UPLOAD_FILES = 10;

const PDF_MAGIC_HEADER = "%PDF-";

const documentsStore = new Map<string, DocumentRecord>();
const mockFileStorage = new Map<string, Buffer>();

function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName).replace(/[\u0000-\u001f<>:"/\\|?*]+/g, "_").trim();
  if (!base) return "document.pdf";
  return base.toLowerCase().endsWith(".pdf") ? base : `${base}.pdf`;
}

function validatePdfFile(file: UploadedFileInput, maxSizeBytes: number): void {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext !== ".pdf" || file.mimetype !== "application/pdf") {
    throw new AppError(
      400,
      "INVALID_FILE_TYPE",
      `Only PDF files are supported ("${sanitizeFilename(file.originalname)}").`,
    );
  }

  if (file.size <= 0 || file.buffer.length <= 0) {
    throw new AppError(
      400,
      "EMPTY_FILE",
      `Uploaded file "${sanitizeFilename(file.originalname)}" is empty.`,
    );
  }

  if (file.size > maxSizeBytes) {
    throw new AppError(
      413,
      "FILE_TOO_LARGE",
      `File "${sanitizeFilename(file.originalname)}" exceeds the maximum allowed size.`,
    );
  }

  const header = file.buffer.subarray(0, 5).toString("ascii");
  if (header !== PDF_MAGIC_HEADER) {
    throw new AppError(
      400,
      "INVALID_FILE_TYPE",
      `File "${sanitizeFilename(file.originalname)}" is not a valid PDF document.`,
    );
  }
}

function toPublicDocument(record: DocumentRecord): PublicDocument {
  return {
    id: record.id,
    name: record.name,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    status: record.status,
    version: record.version,
    uploadedAt: record.uploadedAt,
    updatedAt: record.updatedAt,
  };
}

function getOwnedRecordOrThrow(userId: string, documentId: string): DocumentRecord {
  const record = documentsStore.get(documentId);
  if (!record) {
    throw new AppError(404, "DOCUMENT_NOT_FOUND", "Document not found.");
  }

  if (record.userId !== userId) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "You do not have permission to access this document.",
    );
  }

  return record;
}

export function createDocumentsService(maxFileSizeBytes = MAX_PDF_SIZE_BYTES) {
  return {
    upload(userId: string, files: UploadedFileInput[]): PublicDocument[] {
      if (!files || files.length === 0) {
        throw new AppError(
          400,
          "NO_FILE_PROVIDED",
          "At least one PDF file is required.",
        );
      }

      for (const file of files) {
        validatePdfFile(file, maxFileSizeBytes);
      }

      const now = new Date().toISOString();
      const created: PublicDocument[] = [];

      for (const file of files) {
        const id = randomUUID();
        const storageKey = `users/${userId}/documents/${id}/${randomUUID()}.pdf`;
        const record: DocumentRecord = {
          id,
          userId,
          name: sanitizeFilename(file.originalname),
          mimeType: "application/pdf",
          sizeBytes: file.size,
          storageKey,
          status: "uploaded",
          version: 1,
          uploadedAt: now,
          updatedAt: now,
        };

        mockFileStorage.set(storageKey, Buffer.from(file.buffer));
        documentsStore.set(id, record);
        created.push(toPublicDocument(record));
      }

      return created;
    },

    list(userId: string, query: ListDocumentsQuery): PublicDocument[] {
      const search = query.search?.toLowerCase();
      const userDocs = Array.from(documentsStore.values()).filter((doc) => {
        if (doc.userId !== userId) return false;
        if (!search) return true;
        return (
          doc.name.toLowerCase().includes(search) ||
          doc.status.toLowerCase().includes(search)
        );
      });

      const multiplier = query.sortDir === "asc" ? 1 : -1;
      userDocs.sort((a, b) => {
        if (query.sortBy === "sizeBytes") {
          return (a.sizeBytes - b.sizeBytes) * multiplier;
        }
        if (query.sortBy === "uploadedAt") {
          return (
            (new Date(a.uploadedAt).getTime() -
              new Date(b.uploadedAt).getTime()) *
            multiplier
          );
        }
        return a[query.sortBy].localeCompare(b[query.sortBy]) * multiplier;
      });

      return userDocs.map(toPublicDocument);
    },

    getById(userId: string, documentId: string): PublicDocument {
      const record = getOwnedRecordOrThrow(userId, documentId);
      return toPublicDocument(record);
    },

    rename(userId: string, documentId: string, nextName: string): PublicDocument {
      const record = getOwnedRecordOrThrow(userId, documentId);
      record.name = sanitizeFilename(nextName);
      record.updatedAt = new Date().toISOString();
      documentsStore.set(record.id, record);
      return toPublicDocument(record);
    },

    remove(userId: string, documentId: string): void {
      const record = getOwnedRecordOrThrow(userId, documentId);
      mockFileStorage.delete(record.storageKey);
      documentsStore.delete(record.id);
    },
  };
}

export type DocumentsService = ReturnType<typeof createDocumentsService>;
export const documentsService = createDocumentsService();

export function resetMockDocumentStore(): void {
  documentsStore.clear();
  mockFileStorage.clear();
}

export function getMockStorageCount(): number {
  return mockFileStorage.size;
}
