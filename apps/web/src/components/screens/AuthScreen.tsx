"use client";

import { useEffect, useState } from "react";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm/component";
import { LoginForm } from "@/components/auth/LoginForm/component";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm/component";
import { SignUpForm } from "@/components/auth/SignUpForm/component";
import type { AuthMode } from "@/components/auth/types";

export interface AuthScreenProps {
  initialMode?: AuthMode;
}

interface HashState {
  mode: AuthMode;
  recoveryToken?: string;
  recoveryError?: string;
  loginInfo?: string;
  hasAuthHash: boolean;
}

function readInitialHashState(fallbackMode: AuthMode): HashState {
  if (typeof window === "undefined") {
    return { mode: fallbackMode, hasAuthHash: false };
  }

  const hash = window.location.hash;
  if (!hash || hash.length <= 1) {
    return { mode: fallbackMode, hasAuthHash: false };
  }

  const params = new URLSearchParams(hash.slice(1));
  const accessToken = params.get("access_token");
  const type = params.get("type");
  const errorDesc = params.get("error_description");

  if (errorDesc) {
    return {
      mode: "reset-password",
      recoveryError: errorDesc,
      hasAuthHash: true,
    };
  }

  if (type === "recovery" && accessToken) {
    return {
      mode: "reset-password",
      recoveryToken: accessToken,
      hasAuthHash: true,
    };
  }

  if (type === "signup" && accessToken) {
    return {
      mode: "login",
      loginInfo: "Email confirmed. Please sign in to access your workspace.",
      hasAuthHash: true,
    };
  }

  return { mode: fallbackMode, hasAuthHash: false };
}

export function AuthScreen({ initialMode = "login" }: AuthScreenProps) {
  const [initialState] = useState<HashState>(() =>
    readInitialHashState(initialMode),
  );
  const [mode, setMode] = useState<AuthMode>(initialState.mode);

  useEffect(() => {
    if (initialState.hasAuthHash) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }, [initialState.hasAuthHash]);

  if (mode === "signup") {
    return <SignUpForm onSwitchMode={setMode} />;
  }

  if (mode === "forgot-password") {
    return <ForgotPasswordForm onSwitchMode={setMode} />;
  }

  if (mode === "reset-password") {
    return (
      <ResetPasswordForm
        onSwitchMode={setMode}
        recoveryToken={initialState.recoveryToken}
        initialError={initialState.recoveryError}
      />
    );
  }

  return <LoginForm onSwitchMode={setMode} infoMessage={initialState.loginInfo} />;
}
