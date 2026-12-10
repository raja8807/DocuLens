import Link from "next/link";
import { cn } from "@/lib/cn";

export interface DocuLensBrandProps {
  compact?: boolean;
  href?: string;
  className?: string;
}

export function DocuLensBrand({
  compact = false,
  href = "/",
  className,
}: DocuLensBrandProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-[var(--radius-md)] text-ink focus-visible:outline-none",
        className,
      )}
    >
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-surface shadow-[var(--shadow-subtle)]">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-ink"
        >
          {/* Chat bubble + document lines + magnifying lens + subtle AI sparkles */}
          <path
            d="M4 5.5C4 4.67 4.67 4 5.5 4H14.5C15.33 4 16 4.67 16 5.5V12.5C16 13.33 15.33 14 14.5 14H9L5.5 17V14H5.5C4.67 14 4 13.33 4 12.5V5.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M7 7.5H12.5M7 10H10.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle
            cx="15.5"
            cy="15.5"
            r="3.2"
            fill="#FFFDF8"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="M17.9 17.9L20.5 20.5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M19.5 4.5V6.5M18.5 5.5H20.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-tight text-ink">
            DocuLens
          </span>
          <span className="mt-0.5 text-[10px] text-ink-muted">
            Citation Workspace
          </span>
        </span>
      ) : null}
    </Link>
  );
}
