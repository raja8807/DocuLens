"use client";

import { useState } from "react";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm/component";
import { LoginForm } from "@/components/auth/LoginForm/component";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm/component";
import { SignUpForm } from "@/components/auth/SignUpForm/component";
import type { AuthMode } from "@/components/auth/types";

export interface AuthScreenProps {
  initialMode?: AuthMode;
}

export function AuthScreen({ initialMode = "login" }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  if (mode === "signup") {
    return <SignUpForm onSwitchMode={setMode} />;
  }

  if (mode === "forgot-password") {
    return <ForgotPasswordForm onSwitchMode={setMode} />;
  }

  if (mode === "reset-password") {
    return <ResetPasswordForm onSwitchMode={setMode} />;
  }

  return <LoginForm onSwitchMode={setMode} />;
}
