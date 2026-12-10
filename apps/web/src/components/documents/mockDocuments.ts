import type { DocumentItem } from "./types";

export const initialMockDocuments: DocumentItem[] = [
  {
    id: "doc-1",
    name: "Q3-2026-Financial-Statements.pdf",
    fileType: "PDF",
    sizeBytes: 2_480_120,
    uploadedAt: "2026-12-09T14:20:00Z",
    status: "processed",
    pageCount: 42,
    version: 2,
  },
  {
    id: "doc-2",
    name: "Vendor-Master-Services-Agreement.pdf",
    fileType: "PDF",
    sizeBytes: 1_145_600,
    uploadedAt: "2026-12-08T09:45:00Z",
    status: "processed",
    pageCount: 18,
    version: 1,
  },
  {
    id: "doc-3",
    name: "SOC2-Type-II-Compliance-Report.pdf",
    fileType: "PDF",
    sizeBytes: 5_890_432,
    uploadedAt: "2026-12-10T11:10:00Z",
    status: "processing",
    pageCount: 86,
    version: 1,
  },
  {
    id: "doc-4",
    name: "Employee-Handbook-2026-Draft.pdf",
    fileType: "PDF",
    sizeBytes: 842_300,
    uploadedAt: "2026-12-10T16:05:00Z",
    status: "uploaded",
    pageCount: 27,
    version: 1,
  },
  {
    id: "doc-5",
    name: "Scanned-Legacy-Invoice-Batch.pdf",
    fileType: "PDF",
    sizeBytes: 3_210_000,
    uploadedAt: "2026-12-07T17:30:00Z",
    status: "failed",
    version: 1,
  },
];

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function formatUploadDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
