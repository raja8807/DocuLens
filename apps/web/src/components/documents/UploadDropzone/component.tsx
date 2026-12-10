"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Upload } from "lucide-react";
import { cn } from "@/lib/cn";
import { FormAlert } from "@/components/Common/FormAlert";
import { Button, Separator } from "@/components/UI";
import type { DocumentItem, SelectedUploadFile } from "../types";
import { SelectedFileRow } from "./components/SelectedFileRow";
import { partitionSelectedPdfFiles } from "./uploadHelpers";

export interface UploadDropzoneProps {
  onUploadComplete: (documents: DocumentItem[]) => void;
  onClose?: () => void;
}

export function UploadDropzone({
  onUploadComplete,
  onClose,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<SelectedUploadFile[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [uploadSummary, setUploadSummary] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);
  const [uploading, setUploading] = useState(false);

  const appendFiles = (incoming: FileList | null) => {
    setUploadSummary(null);
    const { accepted, error } = partitionSelectedPdfFiles(incoming);
    setValidationError(error);
    if (accepted.length > 0) {
      setFiles((prev) => [...prev, ...accepted]);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    appendFiles(event.target.files);
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    appendFiles(event.dataTransfer.files);
  };

  const handleRemove = (id: string) => {
    setFiles((prev) => prev.filter((item) => item.id !== id));
    setUploadSummary(null);
  };

  const handleStartUpload = () => {
    setValidationError(null);
    setUploadSummary(null);

    if (!files.some((item) => item.uploadState === "ready")) {
      setValidationError("Select at least one PDF file before uploading.");
      return;
    }

    setUploading(true);
    setFiles((prev) =>
      prev.map((item) =>
        item.uploadState === "ready"
          ? { ...item, uploadState: "uploading", progress: 25 }
          : item,
      ),
    );

    window.setTimeout(() => {
      setFiles((prev) =>
        prev.map((item) =>
          item.uploadState === "uploading" ? { ...item, progress: 70 } : item,
        ),
      );
    }, 250);

    window.setTimeout(() => {
      const completedDocs: DocumentItem[] = [];
      let failedCount = 0;

      setFiles((prev) =>
        prev.map((item) => {
          if (item.uploadState !== "uploading") return item;

          if (item.name.toLowerCase().includes("fail")) {
            failedCount += 1;
            return {
              ...item,
              uploadState: "error",
              progress: 0,
              errorMessage: "Simulated upload error for preview.",
            };
          }

          completedDocs.push({
            id: `doc-${crypto.randomUUID()}`,
            name: item.name,
            fileType: "PDF",
            sizeBytes: item.sizeBytes,
            uploadedAt: new Date().toISOString(),
            status: "uploaded",
            version: 1,
          });

          return { ...item, uploadState: "success", progress: 100 };
        }),
      );

      if (completedDocs.length > 0) {
        onUploadComplete(completedDocs);
      }

      setUploading(false);
      if (failedCount > 0 && completedDocs.length === 0) {
        setUploadSummary({
          variant: "error",
          message: "Upload failed. Review the file errors below and try again.",
        });
      } else if (failedCount > 0) {
        setUploadSummary({
          variant: "error",
          message: `${completedDocs.length} uploaded; ${failedCount} failed.`,
        });
      } else {
        setUploadSummary({
          variant: "success",
          message: `${completedDocs.length} PDF${completedDocs.length === 1 ? "" : "s"} uploaded and queued for review.`,
        });
      }
    }, 600);
  };

  return (
    <section
      aria-label="Upload PDF documents"
      className="rounded-[var(--radius-lg)] border border-border-subtle bg-paper p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="type-section-heading">Upload PDFs</h2>
          <p className="type-helper mt-0.5">
            Select PDF files to review before starting document processing.
          </p>
        </div>
        {onClose ? (
          <Button variant="ghost" size="sm" onClick={onClose} disabled={uploading}>
            Close
          </Button>
        ) : null}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "mt-4 flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-dashed px-4 py-7 text-center transition-colors",
          dragging
            ? "border-ink bg-accent/60"
            : "border-border-strong bg-surface hover:border-ink/60",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Select PDF files"
        />

        <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-paper text-ink">
          <Upload className="h-4 w-4" aria-hidden="true" />
        </div>

        <p className="type-label mt-3">Drag and drop PDF files here</p>
        <p className="type-meta mt-1">PDF format only · Multiple files supported</p>

        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          Browse Files
        </Button>
      </div>

      {validationError ? (
        <FormAlert variant="error" message={validationError} className="mt-3" />
      ) : null}

      {uploadSummary ? (
        <FormAlert
          variant={uploadSummary.variant}
          message={uploadSummary.message}
          className="mt-3"
        />
      ) : null}

      {files.length > 0 ? (
        <div className="mt-4">
          <Separator variant="dotted" className="mb-3" />
          <div className="mb-2 flex items-center justify-between">
            <span className="type-meta uppercase tracking-wider">
              Selected Files ({files.length})
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={uploading}
              onClick={() => {
                setFiles([]);
                setValidationError(null);
                setUploadSummary(null);
              }}
            >
              Clear
            </Button>
          </div>

          <ul className="flex flex-col gap-2">
            {files.map((item) => (
              <SelectedFileRow key={item.id} item={item} onRemove={handleRemove} />
            ))}
          </ul>

          <div className="mt-4 flex justify-end">
            <Button
              variant="primary"
              size="md"
              loading={uploading}
              onClick={handleStartUpload}
            >
              {uploading ? "Uploading..." : "Upload Selected Files"}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
