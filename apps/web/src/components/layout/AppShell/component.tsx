"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "./components/Sidebar";
import { MobileTopBar } from "./components/MobileTopBar";
import { MobileDrawer } from "./components/MobileDrawer";

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-paper text-ink">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <MobileDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar onOpenMenu={() => setMobileMenuOpen(true)} />

        <main className="flex min-w-0 flex-1 flex-col bg-surface md:my-2 md:mr-2 md:rounded-[var(--radius-lg)] md:border md:border-border-subtle md:shadow-[var(--shadow-subtle)]">
          {children}
        </main>
      </div>
    </div>
  );
}
