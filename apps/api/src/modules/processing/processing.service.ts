import { env } from "../../config/env";
import {
  extractPdfFromSignedUrl,
  type PdfExtractionResult,
} from "../../services/pdf/pdfExtractor";
import { AppError } from "../../utils/errors";
import type { DocumentRow } from "../documents/documents.repository";
import {
  toPublicDocument,
  type PublicDocument,
} from "../documents/documents.service";
import {
  createSupabaseProcessingRepository,
  type DocumentPageRow,
  type ProcessingRepository,
} from "./processing.repository";

export interface PublicDocumentPage {
  pageNumber: number;
  content: string;
  charCount: number;
  requiresOcr: boolean;
}

export interface DocumentContentResult {
  document: PublicDocument;
  pages: PublicDocumentPage[];
}

export interface CreateProcessingServiceOptions {
  repository?: ProcessingRepository;
  extractPdf?: (signedUrl: string) => Promise<PdfExtractionResult>;
  signedUrlTtlSeconds?: number;
  maxConcurrentJobs?: number;
}

const DEFAULT_MAX_CONCURRENT_JOBS = 2;

function toPublicPage(row: DocumentPageRow): PublicDocumentPage {
  return {
    pageNumber: row.page_number,
    content: row.content,
    charCount: row.char_count,
    requiresOcr: Boolean(row.requires_ocr),
  };
}

function assertOwnedDocument(
  row: DocumentRow | null,
  userId: string,
): DocumentRow {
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

export function createProcessingService(
  options: CreateProcessingServiceOptions = {},
) {
  const repository =
    options.repository ?? createSupabaseProcessingRepository();
  const extractPdf = options.extractPdf ?? extractPdfFromSignedUrl;
  const signedUrlTtlSeconds =
    options.signedUrlTtlSeconds ?? env.supabaseSignedUrlTtlSeconds;
  const maxConcurrentJobs =
    options.maxConcurrentJobs ?? DEFAULT_MAX_CONCURRENT_JOBS;

  const activeJobs = new Map<string, Promise<void>>();
  const pendingQueue: Array<() => void> = [];
  let runningCount = 0;

  async function withConcurrencySlot<T>(task: () => Promise<T>): Promise<T> {
    if (runningCount >= maxConcurrentJobs) {
      await new Promise<void>((resolve) => {
        pendingQueue.push(resolve);
      });
    }

    runningCount += 1;
    try {
      return await task();
    } finally {
      runningCount -= 1;
      const next = pendingQueue.shift();
      if (next) next();
    }
  }

  async function runExtractionJob(
    userId: string,
    documentId: string,
    storagePath: string,
  ): Promise<void> {
    try {
      const signedUrl = await repository.createSignedUrl(
        storagePath,
        signedUrlTtlSeconds,
      );
      const extraction = await extractPdf(signedUrl);

      const extractedTextPages = extraction.pages.filter(
        (page) => page.charCount > 0,
      ).length;

      if (extractedTextPages === 0) {
        await repository.saveProcessedResult(documentId, userId, {
          status: "failed",
          pageCount: extraction.pageCount,
          requiresOcr: true,
          ocrRequiredPages: extraction.ocrRequiredPages,
          processingError:
            "No extractable text found; document appears to be scanned or image-only and requires OCR.",
          pages: extraction.pages,
        });
        return;
      }

      await repository.saveProcessedResult(documentId, userId, {
        status: "processed",
        pageCount: extraction.pageCount,
        requiresOcr: extraction.requiresOcr,
        ocrRequiredPages: extraction.ocrRequiredPages,
        processingError: null,
        pages: extraction.pages,
      });
    } catch (error) {
      const safeMessage =
        error instanceof AppError
          ? error.message
          : "Document text extraction failed.";
      await repository.markFailed(documentId, userId, safeMessage).catch(() => undefined);
    }
  }

  return {
    async triggerProcessing(
      userId: string,
      documentId: string,
    ): Promise<PublicDocument> {
      const existing = assertOwnedDocument(
        await repository.findDocumentById(documentId),
        userId,
      );

      if (!existing.storage_path.startsWith(`users/${userId}/`)) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "You do not have permission to process this document.",
        );
      }

      if (existing.status === "processing" || activeJobs.has(documentId)) {
        throw new AppError(
          409,
          "ALREADY_PROCESSING",
          "Document is already being processed.",
        );
      }

      const marked = await repository.markProcessing(documentId, userId);
      if (!marked) {
        throw new AppError(
          409,
          "ALREADY_PROCESSING",
          "Document is already being processed.",
        );
      }

      const jobPromise = withConcurrencySlot(() =>
        runExtractionJob(userId, documentId, marked.storage_path),
      ).finally(() => {
        activeJobs.delete(documentId);
      });

      activeJobs.set(documentId, jobPromise);

      return toPublicDocument(marked);
    },

    async waitForProcessing(documentId: string): Promise<void> {
      const pending = activeJobs.get(documentId);
      if (pending) {
        await pending;
      }
    },

    async getExtractedContent(
      userId: string,
      documentId: string,
    ): Promise<DocumentContentResult> {
      const doc = assertOwnedDocument(
        await repository.findDocumentById(documentId),
        userId,
      );

      const pageRows = await repository.getDocumentPages(documentId, userId);

      return {
        document: toPublicDocument(doc),
        pages: pageRows.map(toPublicPage),
      };
    },
  };
}

export type ProcessingService = ReturnType<typeof createProcessingService>;
export const processingService = createProcessingService();
