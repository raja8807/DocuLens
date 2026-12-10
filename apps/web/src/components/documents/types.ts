import type { DocumentProcessingStatus } from "@/components/Shared/DocumentStatusBadge";

export interface DocumentItem {
  id: string;
  name: string;
  fileType: "PDF";
  sizeBytes: number;
  uploadedAt: string;
  status: DocumentProcessingStatus;
  pageCount?: number;
  version: number;
}

export type DocumentSortField = "name" | "uploadedAt" | "sizeBytes" | "status";
export type SortDirection = "asc" | "desc";

export interface SelectedUploadFile {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  fileType: "PDF";
  uploadState: "ready" | "uploading" | "success" | "error";
  progress: number;
  errorMessage?: string;
}
