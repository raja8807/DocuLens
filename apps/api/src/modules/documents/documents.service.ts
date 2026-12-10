import { randomUUID } from "node:crypto";
import path from "node:path";
import { env } from "../../config/env";
import { AppError } from "../../utils/errors";
import {
  createSupabaseDocumentsRepository,
  type DocumentProcessingStatus,
  type DocumentRow,
  type DocumentsRepository,
} from "./documents.repository";
import type { ListDocumentsQuery } from "./documents.schema";

export type { DocumentProcessingStatus };

export interface PublicDocument {
  id: string;
  name: string;
  mimeType: "application/pdf";
  sizeBytes: number;
  status: DocumentProcessingStatus;
  version: number;
  pageCount: number | null;
  requiresOcr: boolean;
  ocrRequiredPages: number;
  processingError: string | null;
  processedAt: string | null;
  uploadedAt: string;
  updatedAt: string;
}

export interface SignedDocumentUrlResult {
  url: string;
  expiresIn: number;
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

function sanitizeFilename(rawName: string): string {
  const base = path
    .basename(rawName)
    .replace(/[\u0000-\u001f<>:"/\\|?*]+/g, "_")
    .trim();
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

export function toPublicDocument(row: DocumentRow): PublicDocument {
  return {
    id: row.id,
    name: row.name,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes),
    status: row.status,
    version: row.version,
    pageCount: row.page_count ?? null,
    requiresOcr: Boolean(row.requires_ocr),
    ocrRequiredPages: Number(row.ocr_required_pages ?? 0),
    processingError: row.processing_error ?? null,
    processedAt: row.processed_at ?? null,
    uploadedAt: row.uploaded_at,
    updatedAt: row.updated_at,
  };
}

function assertOwnedRow(row: DocumentRow | null, userId: string): DocumentRow {
  if (!row) {
    throw new AppError(404, "DOCUMENT_NOT_FOUND", "Document not found.");
  }

  if (row.user_id !== userId) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "You do not have permission to access this document.",
    );
  }

  return row;
}

export interface CreateDocumentsServiceOptions {
  repository?: DocumentsRepository;
  maxFileSizeBytes?: number;
  signedUrlTtlSeconds?: number;
}

export function createDocumentsService(
  options: CreateDocumentsServiceOptions = {},
) {
  const repository =
    options.repository ?? createSupabaseDocumentsRepository();
  const maxFileSizeBytes = options.maxFileSizeBytes ?? MAX_PDF_SIZE_BYTES;
  const signedUrlTtlSeconds =
    options.signedUrlTtlSeconds ?? env.supabaseSignedUrlTtlSeconds;

  return {
    async upload(
      userId: string,
      files: UploadedFileInput[],
    ): Promise<PublicDocument[]> {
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

      const uploadedPaths: string[] = [];
      const insertedIds: string[] = [];
      const created: PublicDocument[] = [];

      try {
        for (const file of files) {
          const id = randomUUID();
          const storagePath = `users/${userId}/documents/${id}/${randomUUID()}.pdf`;

          await repository.uploadFile(storagePath, file.buffer, "application/pdf");
          uploadedPaths.push(storagePath);

          const row = await repository.insertDocument({
            id,
            user_id: userId,
            name: sanitizeFilename(file.originalname),
            mime_type: "application/pdf",
            size_bytes: file.size,
            storage_path: storagePath,
            status: "uploaded",
            version: 1,
          });
          insertedIds.push(row.id);
          created.push(toPublicDocument(row));
        }

        return created;
      } catch (error) {
        await Promise.allSettled([
          repository.deleteByIds(insertedIds, userId),
          repository.removeFiles(uploadedPaths, true),
        ]);
        throw error;
      }
    },

    async list(
      userId: string,
      query: ListDocumentsQuery,
    ): Promise<PublicDocument[]> {
      const rows = await repository.listByUser(userId, query);
      return rows.map(toPublicDocument);
    },

    async getById(userId: string, documentId: string): Promise<PublicDocument> {
      const row = await repository.findById(documentId);
      const owned = assertOwnedRow(row, userId);
      return toPublicDocument(owned);
    },

    async getSignedUrl(
      userId: string,
      documentId: string,
    ): Promise<SignedDocumentUrlResult> {
      const row = await repository.findById(documentId);
      const owned = assertOwnedRow(row, userId);

      if (!owned.storage_path.startsWith(`users/${userId}/`)) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "You do not have permission to access this document.",
        );
      }

      const url = await repository.createSignedUrl(
        owned.storage_path,
        signedUrlTtlSeconds,
      );

      return {
        url,
        expiresIn: signedUrlTtlSeconds,
      };
    },

    async rename(
      userId: string,
      documentId: string,
      nextName: string,
    ): Promise<PublicDocument> {
      const existing = await repository.findById(documentId);
      assertOwnedRow(existing, userId);

      const updated = await repository.updateName(
        documentId,
        userId,
        sanitizeFilename(nextName),
        new Date().toISOString(),
      );

      return toPublicDocument(assertOwnedRow(updated, userId));
    },

    async remove(userId: string, documentId: string): Promise<void> {
      const existing = await repository.findById(documentId);
      const owned = assertOwnedRow(existing, userId);

      await repository.removeFiles([owned.storage_path], false);
      await repository.deleteById(owned.id, userId);
    },
  };
}

export type DocumentsService = ReturnType<typeof createDocumentsService>;
export const documentsService = createDocumentsService();
