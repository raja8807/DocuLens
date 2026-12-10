"use client";

import { useState, type FormEvent } from "react";
import { FormAlert } from "@/components/Common/FormAlert";
import { Button, Input, Separator } from "@/components/UI";
import { AuthHeader } from "../AuthHeader";
import { PasswordInput } from "../PasswordInput";
import type { AuthMode } from "../types";
import { validateEmail, validatePassword } from "../validation";

interface LoginErrors {
  email?: string;
  password?: string;
}

export interface LoginFormProps {
  onSwitchMode: (mode: AuthMode) => void;
}

export function LoginForm({ onSwitchMode }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ variant: "error" | "success"; message: string } | null>(
    null,
  );

  const validateField = (field: "email" | "password", value: string) => {
    const error =
      field === "email" ? validateEmail(value) : validatePassword(value);
    setErrors((prev) => ({ ...prev, [field]: error }));
    return error;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    setTouched({ email: true, password: true });

    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    setErrors({ email: emailError, password: passwordError });

    if (emailError || passwordError) {
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setStatus({
        variant: "success",
        message: "Credentials validated. Workspace sign-in will connect in a later block.",
      });
    }, 600);
  };

  return (
    <div>
      <AuthHeader
        title="Sign in to DocuLens"
        description="Access your private document workspace."
      />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {status ? (
          <FormAlert variant={status.variant} message={status.message} />
        ) : null}

        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          disabled={submitting}
          error={touched.email ? errors.email : undefined}
          onChange={(e) => {
            const next = e.target.value;
            setEmail(next);
            if (touched.email) validateField("email", next);
          }}
          onBlur={() => {
            setTouched((prev) => ({ ...prev, email: true }));
            validateField("email", email);
          }}
        />

        <div className="flex flex-col gap-1.5">
          <PasswordInput
            label="Password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            disabled={submitting}
            error={touched.password ? errors.password : undefined}
            onChange={(e) => {
              const next = e.target.value;
              setPassword(next);
              if (touched.password) validateField("password", next);
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, password: true }));
              validateField("password", password);
            }}
          />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onSwitchMode("forgot-password")}
              className="type-helper cursor-pointer underline decoration-border-strong underline-offset-4 hover:text-ink"
            >
              Forgot password?
            </button>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          className="mt-1 w-full"
        >
          {submitting ? "Signing in..." : "Sign In"}
        </Button>
      </form>

      <Separator variant="dotted" className="my-5" />

      <p className="type-helper text-center">
        New to DocuLens?{" "}
        <button
          type="button"
          onClick={() => onSwitchMode("signup")}
          className="cursor-pointer font-medium text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink"
        >
          Create an account
        </button>
      </p>
    </div>
  );
}
