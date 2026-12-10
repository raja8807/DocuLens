"use client";

import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { FormAlert } from "@/components/Common/FormAlert";
import { Button, Input, Separator } from "@/components/UI";
import { AuthHeader } from "../AuthHeader";
import type { AuthMode } from "../types";
import { validateEmail } from "../validation";

export interface ForgotPasswordFormProps {
  onSwitchMode: (mode: AuthMode) => void;
}

export function ForgotPasswordForm({ onSwitchMode }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);

    const nextError = validateEmail(email);
    setError(nextError);
    if (nextError) {
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setSent(true);
    }, 600);
  };

  if (sent) {
    return (
      <div>
        <AuthHeader
          title="Reset link requested"
          description="Check your inbox for further instructions."
        />

        <div className="flex flex-col gap-4">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-paper text-ink">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>

          <FormAlert
            variant="success"
            message={`If an account exists for ${email.trim()}, a password reset link has been sent.`}
          />

          <div className="flex flex-col gap-2 pt-1">
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => onSwitchMode("login")}
            >
              Back to Sign In
            </Button>

            <Button
              variant="secondary"
              size="md"
              className="w-full"
              onClick={() => onSwitchMode("reset-password")}
            >
              Set New Password
            </Button>

            <Button
              variant="ghost"
              size="md"
              className="w-full"
              onClick={() => setSent(false)}
            >
              Use a different email
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AuthHeader
        title="Reset your password"
        description="Enter your account email and we will send a password reset link."
      />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          disabled={submitting}
          error={touched ? error : undefined}
          onChange={(e) => {
            const next = e.target.value;
            setEmail(next);
            if (touched) setError(validateEmail(next));
          }}
          onBlur={() => {
            setTouched(true);
            setError(validateEmail(email));
          }}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          className="mt-1 w-full"
        >
          {submitting ? "Sending link..." : "Send Reset Link"}
        </Button>
      </form>

      <Separator variant="dotted" className="my-5" />

      <p className="type-helper text-center">
        Remembered your password?{" "}
        <button
          type="button"
          onClick={() => onSwitchMode("login")}
          className="cursor-pointer font-medium text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink"
        >
          Back to sign in
        </button>
      </p>
    </div>
  );
}
