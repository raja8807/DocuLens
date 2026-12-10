"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronsUpDown, FileText, LogOut, Settings } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAuth } from "@/components/auth/AuthProvider";
import { Avatar, Dropdown, DropdownItem, Separator, Tooltip } from "@/components/UI";

export interface UserProfileFooterProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function UserProfileFooter({
  collapsed = false,
  onNavigate,
}: UserProfileFooterProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const displayEmail = user?.email ?? "Workspace User";

  const handleNavigate = (path: string) => {
    onNavigate?.();
    router.push(path);
  };

  const handleLogout = async () => {
    setSigningOut(true);
    onNavigate?.();
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="pt-2">
      <Separator variant="dotted" className="mb-2.5" />

      <Dropdown
        placement="top"
        align="left"
        className="w-full"
        menuClassName="w-56"
        trigger={({ toggle }) => {
          const button = (
            <button
              type="button"
              onClick={toggle}
              aria-label="Workspace profile menu"
              className={cn(
                "flex w-full items-center gap-2.5 rounded-[var(--radius-md)] border border-transparent p-1.5 text-left transition-colors cursor-pointer",
                "hover:border-border-subtle hover:bg-surface",
                collapsed && "justify-center",
              )}
            >
              <Avatar name={displayEmail} size="sm" />
              {!collapsed ? (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-ink">
                      {displayEmail}
                    </span>
                    <span className="type-meta block truncate">
                      Private workspace
                    </span>
                  </span>
                  <ChevronsUpDown
                    className="h-3.5 w-3.5 shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                </>
              ) : null}
            </button>
          );

          if (collapsed) {
            return (
              <Tooltip content={displayEmail} position="right">
                {button}
              </Tooltip>
            );
          }

          return button;
        }}
      >
        <DropdownItem
          icon={<FileText className="h-3.5 w-3.5" />}
          onClick={() => handleNavigate("/documents")}
        >
          Manage Documents
        </DropdownItem>
        <DropdownItem
          icon={<Settings className="h-3.5 w-3.5" />}
          onClick={() => handleNavigate("/settings")}
        >
          Workspace Settings
        </DropdownItem>
        <Separator className="my-1" />
        <DropdownItem
          variant="danger"
          disabled={signingOut}
          icon={<LogOut className="h-3.5 w-3.5" />}
          onClick={() => void handleLogout()}
        >
          {signingOut ? "Signing out..." : "Sign out"}
        </DropdownItem>
      </Dropdown>
    </div>
  );
}
