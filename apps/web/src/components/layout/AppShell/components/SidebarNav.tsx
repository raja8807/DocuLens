"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  History,
  MessageSquarePlus,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Tooltip } from "@/components/UI";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const navItems: NavItem[] = [
  { label: "New Chat", href: "/", icon: MessageSquarePlus },
  { label: "Documents", href: "/documents", icon: FileText },
  { label: "Chat History", href: "/history", icon: History },
  { label: "Settings", href: "/settings", icon: Settings },
];

export interface SidebarNavProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarNav({ collapsed = false, onNavigate }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary navigation" className="flex flex-col gap-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        const link = (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex h-9 items-center gap-2.5 rounded-[var(--radius-md)] border text-xs font-medium transition-colors",
              collapsed ? "justify-center px-0" : "px-2.5",
              isActive
                ? "border-border-strong bg-accent text-ink"
                : "border-transparent text-ink-secondary hover:bg-accent/55 hover:text-ink",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span className="truncate">{item.label}</span> : null}
          </Link>
        );

        if (collapsed) {
          return (
            <Tooltip key={item.href} content={item.label} position="right">
              {link}
            </Tooltip>
          );
        }

        return link;
      })}
    </nav>
  );
}
