import Image from "next/image";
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
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-surface p-1 shadow-[var(--shadow-subtle)]">
        <Image
          src="/doculens-logo.png"
          alt="DocuLens logo"
          width={22}
          height={22}
          className="h-full w-full object-contain"
          priority
        />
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
