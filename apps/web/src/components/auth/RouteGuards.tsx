"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoadingIndicator } from "@/components/UI";
import { useAuth } from "./AuthProvider";

function isRecoveryFlow(): boolean {
  if (typeof window === "undefined") return false;
  const search = window.location.search;
  const hash = window.location.hash;
  return (
    search.includes("mode=reset-password") || hash.includes("type=recovery")
  );
}

export function WorkspaceGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status } = useAuth();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-paper">
        <LoadingIndicator size="md" label="Verifying session..." />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return null;
  }

  return <>{children}</>;
}

export function GuestGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status } = useAuth();

  useEffect(() => {
    if (status === "authenticated" && !isRecoveryFlow()) {
      router.replace("/");
    }
  }, [status, router]);

  if (status === "loading" && !isRecoveryFlow()) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-paper">
        <LoadingIndicator size="md" label="Loading..." />
      </div>
    );
  }

  if (status === "authenticated" && !isRecoveryFlow()) {
    return null;
  }

  return <>{children}</>;
}
