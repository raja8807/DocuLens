import type { ReactNode } from "react";
import { DocuLensBrand } from "@/components/Common/DocuLensBrand";

export interface AuthShellProps {
  children: ReactNode;
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-paper px-4 py-8 text-ink sm:px-6 sm:py-12">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex justify-center">
          <DocuLensBrand />
        </div>

        <main className="rounded-[var(--radius-lg)] border border-border-subtle bg-surface p-6 shadow-[var(--shadow-subtle)] sm:p-7">
          {children}
        </main>

        <p className="type-meta mt-5 text-center">
          Private document workspace · Answers grounded in your sources
        </p>
      </div>
    </div>
  );
}
