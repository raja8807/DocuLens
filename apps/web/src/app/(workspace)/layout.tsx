import type { ReactNode } from "react";
import { WorkspaceGuard } from "@/components/auth/RouteGuards";
import { AppShell } from "@/components/layout/AppShell/component";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <WorkspaceGuard>
      <AppShell>{children}</AppShell>
    </WorkspaceGuard>
  );
}
