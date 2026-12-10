import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell/component";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
