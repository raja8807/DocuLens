"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  clearStoredSession,
  getStoredAccessToken,
  setStoredSession,
} from "@/lib/authStorage";
import { authService } from "@/services/authService";
import type { AuthSession, AuthUser } from "@/types/auth";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  applySession: (user: AuthUser, session: AuthSession) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const refreshUser = useCallback(async () => {
    const token = getStoredAccessToken();
    if (!token) {
      setUser(null);
      setStatus("unauthenticated");
      return;
    }

    try {
      const currentUser = await authService.getMe();
      setUser(currentUser);
      setStatus("authenticated");
    } catch {
      clearStoredSession();
      setUser(null);
      setStatus("unauthenticated");
    }
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      const token = await Promise.resolve(getStoredAccessToken());
      if (!active) return;

      if (!token) {
        setUser(null);
        setStatus("unauthenticated");
        return;
      }

      try {
        const currentUser = await authService.getMe();
        if (!active) return;
        setUser(currentUser);
        setStatus("authenticated");
      } catch {
        if (!active) return;
        clearStoredSession();
        setUser(null);
        setStatus("unauthenticated");
      }
    };

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const applySession = useCallback((nextUser: AuthUser, session: AuthSession) => {
    setStoredSession({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    });
    setUser(nextUser);
    setStatus("authenticated");
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredAccessToken()) {
        await authService.logout();
      }
    } catch {
      // Clear local session even if the server token was already expired/revoked
    } finally {
      clearStoredSession();
      setUser(null);
      setStatus("unauthenticated");
      router.replace("/login");
    }
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      applySession,
      logout,
      refreshUser,
    }),
    [user, status, applySession, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
