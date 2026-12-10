import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/cn";

export interface FormAlertProps {
  variant?: "error" | "success" | "info";
  message: string;
  className?: string;
}

const variantStyles: Record<
  NonNullable<FormAlertProps["variant"]>,
  { container: string; Icon: typeof AlertCircle; role: "alert" | "status" }
> = {
  error: {
    container:
      "border-status-error-border bg-status-error-bg text-status-error-text",
    Icon: AlertCircle,
    role: "alert",
  },
  success: {
    container:
      "border-status-success-border bg-status-success-bg text-status-success-text",
    Icon: CheckCircle2,
    role: "status",
  },
  info: {
    container: "border-border-subtle bg-paper text-ink-secondary",
    Icon: Info,
    role: "status",
  },
};

export function FormAlert({
  variant = "info",
  message,
  className,
}: FormAlertProps) {
  const { container, Icon, role } = variantStyles[variant];

  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-2.5 rounded-[var(--radius-md)] border px-3 py-2.5 text-xs leading-relaxed",
        container,
        className,
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
