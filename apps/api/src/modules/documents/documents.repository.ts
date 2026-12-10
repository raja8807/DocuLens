import type { SupabaseClient } from "@supabase/supabase-js";
import { env } from "../../config/env";
import { getSupabaseAdminClient } from "../../config/supabase";
import { AppError } from "../../utils/errors";
import type { ListDocumentsQuery } from "./documents.schema";

export type DocumentProcessingStatus =
  | "uploaded"
  | "processing"
  | "processed"
  | "failed"
  | "replacing";

export interface DocumentRow {
  id: string;
  user_id: string;
  name: string;
  mime_type: "application/pdf";
  size_bytes: number;
  storage_path: string;
  status: DocumentProcessingStatus;
  version: number;
  page_count: number | null;
  requires_ocr: boolean;
  ocr_required_pages: number;
  processing_error: string | null;
  processed_at: string | null;
  uploaded_at: string;
  updated_at: string;
}

export interface NewDocumentRow {
  id: string;
  user_id: string;
  name: string;
  mime_type: "application/pdf";
  size_bytes: number;
  storage_path: string;
  status: DocumentProcessingStatus;
  version: number;
}

export interface DocumentsRepository {
  uploadFile(storagePath: string, buffer: Buffer, contentType: string): Promise<void>;
  removeFiles(storagePaths: string[], ignoreNotFound?: boolean): Promise<void>;
  createSignedUrl(storagePath: string, expiresInSeconds: number): Promise<string>;
  insertDocument(row: NewDocumentRow): Promise<DocumentRow>;
  listByUser(userId: string, query: ListDocumentsQuery): Promise<DocumentRow[]>;
  findById(documentId: string): Promise<DocumentRow | null>;
  updateName(
    documentId: string,
    userId: string,
    name: string,
    updatedAt: string,
  ): Promise<DocumentRow | null>;
  deleteById(documentId: string, userId: string): Promise<void>;
  deleteByIds(documentIds: string[], userId: string): Promise<void>;
}

const SORT_COLUMN_MAP: Record<ListDocumentsQuery["sortBy"], string> = {
  name: "name",
  uploadedAt: "uploaded_at",
  sizeBytes: "size_bytes",
  status: "status",
};

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function createSupabaseDocumentsRepository(
  getClient: () => SupabaseClient = getSupabaseAdminClient,
  bucketName: string = env.supabaseStorageBucket,
): DocumentsRepository {
  return {
    async uploadFile(storagePath, buffer, contentType) {
      const supabase = getClient();
      const { error } = await supabase.storage
        .from(bucketName)
        .upload(storagePath, buffer, {
          contentType,
          upsert: false,
        });

      if (error) {
        throw new AppError(
          502,
          "STORAGE_UPLOAD_FAILED",
          "Failed to store uploaded document.",
        );
      }
    },

    async removeFiles(storagePaths, ignoreNotFound = false) {
      if (storagePaths.length === 0) return;

      const supabase = getClient();
      const { error } = await supabase.storage
        .from(bucketName)
        .remove(storagePaths);

      if (error && !ignoreNotFound) {
        throw new AppError(
          502,
          "STORAGE_DELETE_FAILED",
          "Failed to delete document file from storage.",
        );
      }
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
          "Unable to generate temporary document access URL.",
        );
      }

      return data.signedUrl;
    },

    async insertDocument(row) {
      const supabase = getClient();
      const { data, error } = await supabase
        .from("documents")
        .insert(row)
        .select("*")
        .single();

      if (error || !data) {
        throw new AppError(
          500,
          "DATABASE_ERROR",
          "Failed to save document metadata.",
        );
      }

      return data as DocumentRow;
    },

    async listByUser(userId, query) {
      const supabase = getClient();
      let dbQuery = supabase
        .from("documents")
        .select("*")
        .eq("user_id", userId);

      if (query.search) {
        const pattern = `%${escapeLikePattern(query.search)}%`;
        dbQuery = dbQuery.ilike("name", pattern);
      }

      const sortColumn = SORT_COLUMN_MAP[query.sortBy];
      const { data, error } = await dbQuery.order(sortColumn, {
        ascending: query.sortDir === "asc",
      });

      if (error) {
        throw new AppError(
          500,
          "DATABASE_ERROR",
          "Failed to retrieve documents.",
        );
      }

      return (data ?? []) as DocumentRow[];
    },

    async findById(documentId) {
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
          "Failed to retrieve document.",
        );
      }

      return (data as DocumentRow | null) ?? null;
    },

    async updateName(documentId, userId, name, updatedAt) {
      const supabase = getClient();
      const { data, error } = await supabase
        .from("documents")
        .update({ name, updated_at: updatedAt })
        .eq("id", documentId)
        .eq("user_id", userId)
        .select("*")
        .maybeSingle();

      if (error) {
        throw new AppError(
          500,
          "DATABASE_ERROR",
          "Failed to rename document.",
        );
      }

      return (data as DocumentRow | null) ?? null;
    },

    async deleteById(documentId, userId) {
      const supabase = getClient();
      const { error } = await supabase
        .from("documents")
        .delete()
        .eq("id", documentId)
        .eq("user_id", userId);

      if (error) {
        throw new AppError(
          500,
          "DATABASE_ERROR",
          "Failed to delete document metadata.",
        );
      }
    },

    async deleteByIds(documentIds, userId) {
      if (documentIds.length === 0) return;

      const supabase = getClient();
      await supabase
        .from("documents")
        .delete()
        .in("id", documentIds)
        .eq("user_id", userId);
    },
  };
}
