import type { SupabaseClient } from "@supabase/supabase-js";
import { env } from "../../config/env";
import { getSupabaseAdminClient } from "../../config/supabase";
import type { ExtractedPdfPage } from "../../services/pdf/pdfExtractor";
import { AppError } from "../../utils/errors";
import type { DocumentRow } from "../documents/documents.repository";

export interface DocumentPageRow {
  id: string;
  document_id: string;
  user_id: string;
  page_number: number;
  content: string;
  char_count: number;
  requires_ocr: boolean;
  created_at: string;
}

export interface SaveProcessedResultInput {
  status: "processed" | "failed";
  pageCount: number;
  requiresOcr: boolean;
  ocrRequiredPages: number;
  processingError: string | null;
  pages: ExtractedPdfPage[];
}

export interface ProcessingRepository {
  findDocumentById(documentId: string): Promise<DocumentRow | null>;
  markProcessing(documentId: string, userId: string): Promise<DocumentRow | null>;
  saveProcessedResult(
    documentId: string,
    userId: string,
    input: SaveProcessedResultInput,
  ): Promise<DocumentRow>;
  markFailed(
    documentId: string,
    userId: string,
    errorMessage: string,
  ): Promise<DocumentRow | null>;
  getDocumentPages(
    documentId: string,
    userId: string,
  ): Promise<DocumentPageRow[]>;
  createSignedUrl(storagePath: string, expiresInSeconds: number): Promise<string>;
}

const PAGE_INSERT_BATCH_SIZE = 100;

export function createSupabaseProcessingRepository(
  getClient: () => SupabaseClient = getSupabaseAdminClient,
  bucketName: string = env.supabaseStorageBucket,
): ProcessingRepository {
  return {
    async findDocumentById(documentId) {
      const supabase = getClient();
      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .eq("id", documentId)
        .maybeSingle();

      if (error) {
        throw new AppError(
          500,
          "DATABASE_ERROR",
          "Failed to retrieve document for processing.",
        );
      }

      return (data as DocumentRow | null) ?? null;
    },

    async markProcessing(documentId, userId) {
      const supabase = getClient();
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("documents")
        .update({
          status: "processing",
          processing_error: null,
          updated_at: now,
        })
        .eq("id", documentId)
        .eq("user_id", userId)
        .neq("status", "processing")
        .select("*")
        .maybeSingle();

      if (error) {
        throw new AppError(
          500,
          "DATABASE_ERROR",
          "Failed to mark document as processing.",
        );
      }

      return (data as DocumentRow | null) ?? null;
    },

    async saveProcessedResult(documentId, userId, input) {
      const supabase = getClient();

      const { error: deleteError } = await supabase
        .from("document_pages")
        .delete()
        .eq("document_id", documentId)
        .eq("user_id", userId);

      if (deleteError) {
        throw new AppError(
          500,
          "DATABASE_ERROR",
          "Failed to clear previous extracted pages.",
        );
      }

      for (let i = 0; i < input.pages.length; i += PAGE_INSERT_BATCH_SIZE) {
        const batch = input.pages
          .slice(i, i + PAGE_INSERT_BATCH_SIZE)
          .map((page) => ({
            document_id: documentId,
            user_id: userId,
            page_number: page.pageNumber,
            content: page.content,
            char_count: page.charCount,
            requires_ocr: page.requiresOcr,
          }));

        const { error: insertError } = await supabase
          .from("document_pages")
          .insert(batch);

        if (insertError) {
          throw new AppError(
            500,
            "DATABASE_ERROR",
            "Failed to store extracted document pages.",
          );
        }
      }

      const now = new Date().toISOString();
      const { data, error: updateError } = await supabase
        .from("documents")
        .update({
          status: input.status,
          page_count: input.pageCount,
          requires_ocr: input.requiresOcr,
          ocr_required_pages: input.ocrRequiredPages,
          processing_error: input.processingError,
          processed_at: now,
          updated_at: now,
        })
        .eq("id", documentId)
        .eq("user_id", userId)
        .select("*")
        .single();

      if (updateError || !data) {
        throw new AppError(
          500,
          "DATABASE_ERROR",
          "Failed to update processed document status.",
        );
      }

      return data as DocumentRow;
    },

    async markFailed(documentId, userId, errorMessage) {
      const supabase = getClient();
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("documents")
        .update({
          status: "failed",
          processing_error: errorMessage,
          updated_at: now,
        })
        .eq("id", documentId)
        .eq("user_id", userId)
        .select("*")
        .maybeSingle();

      if (error) {
        throw new AppError(
          500,
          "DATABASE_ERROR",
          "Failed to record document processing failure.",
        );
      }

      return (data as DocumentRow | null) ?? null;
    },

    async getDocumentPages(documentId, userId) {
      const supabase = getClient();
      const { data, error } = await supabase
        .from("document_pages")
        .select("*")
        .eq("document_id", documentId)
        .eq("user_id", userId)
        .order("page_number", { ascending: true });

      if (error) {
        throw new AppError(
          500,
          "DATABASE_ERROR",
          "Failed to retrieve extracted document pages.",
        );
      }

      return (data ?? []) as DocumentPageRow[];
    },

    async createSignedUrl(storagePath, expiresInSeconds) {
      const supabase = getClient();
      const { data, error } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(storagePath, expiresInSeconds);

      if (error || !data?.signedUrl) {
        throw new AppError(
          502,
          "SIGNED_URL_FAILED",
          "Unable to generate temporary storage URL for processing.",
        );
      }

      return data.signedUrl;
    },
  };
}
