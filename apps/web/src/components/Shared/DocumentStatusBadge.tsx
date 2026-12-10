import {
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { LoadingIndicator } from "@/components/UI";

export type DocumentProcessingStatus =
  | "uploaded"
  | "processing"
  | "processed"
  | "failed"
  | "replacing";

export interface DocumentStatusBadgeProps {
  status: DocumentProcessingStatus;
  className?: string;
}

const statusConfig: Record<
  DocumentProcessingStatus,
  { label: string; classes: string }
> = {
  uploaded: {
    label: "Pending",
    classes: "border-border-subtle bg-paper text-ink-secondary",
  },
  processing: {
    label: "Processing",
    classes:
      "border-status-warning-border bg-status-warning-bg text-status-warning-text",
  },
  processed: {
    label: "Processed",
    classes:
      "border-status-success-border bg-status-success-bg text-status-success-text",
  },
  failed: {
    label: "Failed",
    classes:
      "border-status-error-border bg-status-error-bg text-status-error-text",
  },
  replacing: {
    label: "Replacing",
    classes:
      "border-status-warning-border bg-status-warning-bg text-status-warning-text",
  },
};

export function DocumentStatusBadge({
  status,
  className,
}: DocumentStatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        config.classes,
        className,
      )}
    >
      {status === "uploaded" ? (
        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : status === "processing" ? (
        <LoadingIndicator size="sm" className="text-current" />
      ) : status === "processed" ? (
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : status === "failed" ? (
        <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <RefreshCw className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{config.label}</span>
    </span>
  );
}
