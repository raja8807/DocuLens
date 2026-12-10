"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { FormAlert } from "@/components/Common/FormAlert";
import { Button, Input, Separator } from "@/components/UI";
import { ApiError } from "@/lib/apiClient";
import { authService } from "@/services/authService";
import { AuthHeader } from "../AuthHeader";
import { useAuth } from "../AuthProvider";
import { PasswordInput } from "../PasswordInput";
import type { AuthMode } from "../types";
import {
  validateConfirmPassword,
  validateEmail,
  validatePassword,
} from "../validation";

interface SignUpErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
}

type SignUpField = keyof SignUpErrors;

export interface SignUpFormProps {
  onSwitchMode: (mode: AuthMode) => void;
}

export function SignUpForm({ onSwitchMode }: SignUpFormProps) {
  const router = useRouter();
  const { applySession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState<Partial<Record<SignUpField, boolean>>>({});
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const validateField = (
    field: SignUpField,
    values: { email: string; password: string; confirmPassword: string },
  ) => {
    let error: string | undefined;
    if (field === "email") error = validateEmail(values.email);
    if (field === "password") {
      error = validatePassword(values.password, { requireMinLength: true });
    }
    if (field === "confirmPassword") {
      error = validateConfirmPassword(values.password, values.confirmPassword);
    }
    setErrors((prev) => ({ ...prev, [field]: error }));
    return error;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setTouched({
      email: true,
      password: true,
      confirmPassword: true,
    });

    const nextErrors: SignUpErrors = {
      email: validateEmail(email),
      password: validatePassword(password, { requireMinLength: true }),
      confirmPassword: validateConfirmPassword(password, confirmPassword),
    };
    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await authService.signup({
        email: email.trim(),
        password,
      });

      if (result.data.session) {
        applySession(result.data.user, result.data.session);
        router.replace("/");
        return;
      }

      setSubmittedMessage(
        result.message ??
          `We sent a confirmation link to ${email.trim()}. Confirm your email before signing in.`,
      );
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to create account. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedMessage) {
    return (
      <div>
        <AuthHeader
          title="Check your email"
          description="Confirm your email address to activate your workspace."
        />

        <div className="flex flex-col items-start gap-4">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-status-success-border bg-status-success-bg text-status-success-text">
            <MailCheck className="h-5 w-5" aria-hidden="true" />
          </div>

          <FormAlert variant="success" message={submittedMessage} />

          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => onSwitchMode("login")}
          >
            Back to Sign In
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AuthHeader
        title="Create your workspace"
        description="Upload PDFs and ask citation-backed questions."
      />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {errorMessage ? (
          <FormAlert variant="error" message={errorMessage} />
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
            if (touched.email) {
              validateField("email", { email: next, password, confirmPassword });
            }
          }}
          onBlur={() => {
            setTouched((prev) => ({ ...prev, email: true }));
            validateField("email", { email, password, confirmPassword });
          }}
        />

        <PasswordInput
          label="Password"
          name="password"
          autoComplete="new-password"
          placeholder="Create a password"
          hint="Minimum 8 characters"
          value={password}
          disabled={submitting}
          error={touched.password ? errors.password : undefined}
          onChange={(e) => {
            const next = e.target.value;
            setPassword(next);
            if (touched.password) {
              validateField("password", { email, password: next, confirmPassword });
            }
            if (touched.confirmPassword) {
              validateField("confirmPassword", { email, password: next, confirmPassword });
            }
          }}
          onBlur={() => {
            setTouched((prev) => ({ ...prev, password: true }));
            validateField("password", { email, password, confirmPassword });
          }}
        />

        <PasswordInput
          label="Confirm Password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Repeat your password"
          value={confirmPassword}
          disabled={submitting}
          error={touched.confirmPassword ? errors.confirmPassword : undefined}
          onChange={(e) => {
            const next = e.target.value;
            setConfirmPassword(next);
            if (touched.confirmPassword) {
              validateField("confirmPassword", { email, password, confirmPassword: next });
            }
          }}
          onBlur={() => {
            setTouched((prev) => ({ ...prev, confirmPassword: true }));
            validateField("confirmPassword", { email, password, confirmPassword });
          }}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          className="mt-1 w-full"
        >
          {submitting ? "Creating account..." : "Create Account"}
        </Button>
      </form>

      <Separator variant="dotted" className="my-5" />

      <p className="type-helper text-center">
        Already have an account?{" "}
        <button
          type="button"
          disabled={submitting}
          onClick={() => onSwitchMode("login")}
          className="cursor-pointer font-medium text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink disabled:opacity-50"
        >
          Sign in
        </button>
      </p>
    </div>
  );
}
