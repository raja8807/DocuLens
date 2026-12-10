"use client";

import { AlertCircle, CheckCircle2, FileText, X } from "lucide-react";
import { IconButton, LoadingIndicator } from "@/components/UI";
import { formatFileSize } from "../../mockDocuments";
import type { SelectedUploadFile } from "../../types";

export interface SelectedFileRowProps {
  item: SelectedUploadFile;
  onRemove: (id: string) => void;
}

export function SelectedFileRow({ item, onRemove }: SelectedFileRowProps) {
  return (
    <li className="rounded-[var(--radius-md)] border border-border-subtle bg-surface px-3 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <FileText className="h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink">{item.name}</p>
            <p className="type-meta">
              {item.fileType} · {formatFileSize(item.sizeBytes)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {item.uploadState === "uploading" ? (
            <LoadingIndicator size="sm" label={`${item.progress}%`} />
          ) : item.uploadState === "success" ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-status-success-text">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Uploaded
            </span>
          ) : item.uploadState === "error" ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-status-error-text">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Failed
            </span>
          ) : null}

          {item.uploadState !== "uploading" ? (
            <IconButton
              label={`Remove ${item.name}`}
              size="sm"
              onClick={() => onRemove(item.id)}
              icon={<X className="h-3.5 w-3.5" />}
            />
          ) : null}
        </div>
      </div>

      {item.uploadState === "uploading" ? (
        <div
          className="mt-2 h-1.5 w-full overflow-hidden rounded-[var(--radius-sm)] bg-surface-muted"
          role="progressbar"
          aria-valuenow={item.progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-ink transition-[width] duration-150"
            style={{ width: `${item.progress}%` }}
          />
        </div>
      ) : null}

      {item.errorMessage ? (
        <p className="mt-1.5 text-[11px] text-status-error-text">
          {item.errorMessage}
        </p>
      ) : null}
    </li>
  );
}
