import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export interface LoadingIndicatorProps {
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
}

const sizeClasses: Record<NonNullable<LoadingIndicatorProps["size"]>, string> = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

export function LoadingIndicator({
  size = "md",
  label,
  className,
}: LoadingIndicatorProps) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn("inline-flex items-center gap-2 text-ink-secondary", className)}
    >
      <Loader2
        aria-hidden="true"
        className={cn("animate-spin shrink-0", sizeClasses[size])}
      />
      {label ? <span className="text-xs">{label}</span> : null}
      {!label ? <span className="sr-only">Loading</span> : null}
    </span>
  );
}
