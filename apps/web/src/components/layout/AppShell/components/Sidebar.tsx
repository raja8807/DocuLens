"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/cn";
import { DocuLensBrand } from "@/components/Common/DocuLensBrand";
import { IconButton, Separator, Tooltip } from "@/components/UI";
import { SidebarNav } from "./SidebarNav";
import { RecentConversations } from "./RecentConversations";
import { UserProfileFooter } from "./UserProfileFooter";

export interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  return (
    <aside
      aria-label="Workspace sidebar"
      className={cn(
        "hidden md:flex shrink-0 flex-col border-r border-border-subtle bg-paper transition-[width] duration-200",
        collapsed
          ? "w-[var(--sidebar-collapsed-width)] px-2 py-3"
          : "w-[var(--sidebar-width)] px-3 py-3.5",
      )}
    >
      <div
        className={cn(
          "flex items-center",
          collapsed ? "flex-col gap-2" : "justify-between gap-2",
        )}
      >
        <DocuLensBrand compact={collapsed} />

        <Tooltip
          content={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          position="right"
        >
          <IconButton
            label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            size="sm"
            onClick={onToggleCollapse}
            icon={
              collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )
            }
          />
        </Tooltip>
      </div>

      <Separator variant="dotted" className="my-3" />

      <SidebarNav collapsed={collapsed} />

      <Separator variant="dotted" className="my-3" />

      <RecentConversations collapsed={collapsed} />

      {collapsed ? <div className="flex-1" /> : null}

      <UserProfileFooter collapsed={collapsed} />
    </aside>
  );
}
