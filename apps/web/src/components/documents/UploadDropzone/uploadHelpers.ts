import type { SelectedUploadFile } from "../types";

function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

export function partitionSelectedPdfFiles(incoming: FileList | null): {
  accepted: SelectedUploadFile[];
  error: string | null;
} {
  if (!incoming || incoming.length === 0) {
    return {
      accepted: [],
      error: "No files were selected. Choose at least one PDF file.",
    };
  }

  const rejected: string[] = [];
  const accepted: SelectedUploadFile[] = [];

  Array.from(incoming).forEach((file) => {
    if (!isPdfFile(file)) {
      rejected.push(`${file.name} (unsupported type)`);
      return;
    }
    if (file.size === 0) {
      rejected.push(`${file.name} (empty file)`);
      return;
    }

    accepted.push({
      id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      file,
      name: file.name,
      sizeBytes: file.size,
      fileType: "PDF",
      uploadState: "ready",
      progress: 0,
    });
  });

  const error =
    rejected.length > 0
      ? `Only non-empty PDF files are supported. Skipped: ${rejected.join(", ")}.`
      : null;

  return { accepted, error };
}
