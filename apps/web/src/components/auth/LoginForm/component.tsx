"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FormAlert } from "@/components/Common/FormAlert";
import { Button, Input, Separator } from "@/components/UI";
import { ApiError } from "@/lib/apiClient";
import { authService } from "@/services/authService";
import { AuthHeader } from "../AuthHeader";
import { useAuth } from "../AuthProvider";
import { PasswordInput } from "../PasswordInput";
import type { AuthMode } from "../types";
import { validateEmail, validatePassword } from "../validation";

interface LoginErrors {
  email?: string;
  password?: string;
}

export interface LoginFormProps {
  onSwitchMode: (mode: AuthMode) => void;
  infoMessage?: string;
}

export function LoginForm({ onSwitchMode, infoMessage }: LoginFormProps) {
  const router = useRouter();
  const { applySession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const validateField = (field: "email" | "password", value: string) => {
    const error =
      field === "email" ? validateEmail(value) : validatePassword(value);
    setErrors((prev) => ({ ...prev, [field]: error }));
    return error;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setTouched({ email: true, password: true });

    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    setErrors({ email: emailError, password: passwordError });

    if (emailError || passwordError) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await authService.login({
        email: email.trim(),
        password,
      });

      if (result.data.session) {
        applySession(result.data.user, result.data.session);
        router.replace("/");
        return;
      }

      setErrorMessage("Sign-in succeeded, but no active session was returned.");
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to sign in. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <AuthHeader
        title="Sign in to DocuLens"
        description="Access your private document workspace."
      />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {errorMessage ? (
          <FormAlert variant="error" message={errorMessage} />
        ) : infoMessage ? (
          <FormAlert variant="success" message={infoMessage} />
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
              disabled={submitting}
              onClick={() => onSwitchMode("forgot-password")}
              className="type-helper cursor-pointer underline decoration-border-strong underline-offset-4 hover:text-ink disabled:opacity-50"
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
          disabled={submitting}
          onClick={() => onSwitchMode("signup")}
          className="cursor-pointer font-medium text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink disabled:opacity-50"
        >
          Create an account
        </button>
      </p>
    </div>
  );
}
