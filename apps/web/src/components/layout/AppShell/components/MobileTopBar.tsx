"use client";

import { Menu } from "lucide-react";
import { DocuLensBrand } from "@/components/Common/DocuLensBrand";
import { IconButton } from "@/components/UI";

export interface MobileTopBarProps {
  onOpenMenu: () => void;
}

export function MobileTopBar({ onOpenMenu }: MobileTopBarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border-subtle bg-surface px-3 md:hidden">
      <div className="flex items-center gap-2">
        <IconButton
          label="Open navigation menu"
          variant="secondary"
          size="sm"
          onClick={onOpenMenu}
          icon={<Menu className="h-4 w-4" />}
        />
        <DocuLensBrand />
      </div>
    </header>
  );
}
