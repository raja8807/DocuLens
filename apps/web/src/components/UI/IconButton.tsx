import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { LoadingIndicator } from "./LoadingIndicator";

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  icon: ReactNode;
  variant?: "ghost" | "secondary" | "primary";
  size?: "sm" | "md";
  active?: boolean;
  loading?: boolean;
}

const variantClasses: Record<NonNullable<IconButtonProps["variant"]>, string> = {
  ghost:
    "border border-transparent bg-transparent text-ink-secondary hover:bg-accent/60 hover:text-ink",
  secondary:
    "border border-border-subtle bg-surface text-ink shadow-[var(--shadow-subtle)] hover:border-border-strong hover:bg-surface-muted",
  primary:
    "border border-ink bg-ink text-surface hover:bg-ink/90",
};

const sizeClasses: Record<NonNullable<IconButtonProps["size"]>, string> = {
  sm: "h-8 w-8",
  md: "h-9 w-9",
};

export function IconButton({
  label,
  icon,
  variant = "ghost",
  size = "md",
  active = false,
  loading = false,
  disabled = false,
  className,
  type = "button",
  ...props
}: IconButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      aria-busy={loading || undefined}
      disabled={isDisabled}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
        variantClasses[variant],
        active && variant === "ghost" && "bg-accent text-ink",
        active && variant === "secondary" && "border-border-strong bg-accent",
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {loading ? <LoadingIndicator size="sm" className="text-current" /> : icon}
    </button>
  );
}
