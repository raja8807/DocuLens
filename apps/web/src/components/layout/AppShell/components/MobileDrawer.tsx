"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { DocuLensBrand } from "@/components/Common/DocuLensBrand";
import { IconButton, Separator } from "@/components/UI";
import { SidebarNav } from "./SidebarNav";
import { RecentConversations } from "./RecentConversations";
import { UserProfileFooter } from "./UserProfileFooter";

export interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function MobileDrawer({ open, onClose }: MobileDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    drawerRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex md:hidden">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-ink/30"
      />

      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        tabIndex={-1}
        className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-border-subtle bg-paper px-3 py-3.5 shadow-[var(--shadow-popover)] focus:outline-none"
      >
        <div className="flex items-center justify-between gap-2">
          <DocuLensBrand />
          <IconButton
            label="Close navigation menu"
            size="sm"
            onClick={onClose}
            icon={<X className="h-4 w-4" />}
          />
        </div>

        <Separator variant="dotted" className="my-3" />

        <SidebarNav onNavigate={onClose} />

        <Separator variant="dotted" className="my-3" />

        <RecentConversations onSelect={onClose} />

        <UserProfileFooter onNavigate={onClose} />
      </div>
    </div>
  );
}
