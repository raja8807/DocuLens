import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftElement?: ReactNode;
  rightElement?: ReactNode;
  containerClassName?: string;
}

export function Input({
  id,
  label,
  hint,
  error,
  leftElement,
  rightElement,
  disabled = false,
  className,
  containerClassName,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label ? (
        <label htmlFor={inputId} className="type-label">
          {label}
        </label>
      ) : null}

      <div
        className={cn(
          "flex h-9 items-center gap-2 rounded-[var(--radius-md)] border bg-surface px-3 transition-colors",
          error
            ? "border-status-error-border focus-within:border-status-error-text"
            : "border-border-subtle hover:border-border-strong focus-within:border-ink",
          disabled && "cursor-not-allowed bg-surface-muted opacity-60",
        )}
      >
        {leftElement ? (
          <span className="shrink-0 text-ink-muted">{leftElement}</span>
        ) : null}

        <input
          id={inputId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={descriptionId}
          className={cn(
            "w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none disabled:cursor-not-allowed",
            className,
          )}
          {...props}
        />

        {rightElement ? (
          <span className="shrink-0 text-ink-muted">{rightElement}</span>
        ) : null}
      </div>

      {error ? (
        <p id={descriptionId} className="text-xs text-status-error-text" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={descriptionId} className="type-helper">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
