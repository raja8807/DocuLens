"use client";

import { useState, type FormEvent } from "react";
import { FormAlert } from "@/components/Common/FormAlert";
import { Button, Separator } from "@/components/UI";
import { AuthHeader } from "../AuthHeader";
import { PasswordInput } from "../PasswordInput";
import type { AuthMode } from "../types";
import { validateConfirmPassword, validatePassword } from "../validation";

interface ResetErrors {
  password?: string;
  confirmPassword?: string;
}

export interface ResetPasswordFormProps {
  onSwitchMode: (mode: AuthMode) => void;
}

export function ResetPasswordForm({ onSwitchMode }: ResetPasswordFormProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState<{ password?: boolean; confirmPassword?: boolean }>({});
  const [errors, setErrors] = useState<ResetErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [updated, setUpdated] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched({ password: true, confirmPassword: true });

    const passwordError = validatePassword(password, { requireMinLength: true });
    const confirmError = validateConfirmPassword(password, confirmPassword);
    setErrors({ password: passwordError, confirmPassword: confirmError });

    if (passwordError || confirmError) {
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setUpdated(true);
    }, 600);
  };

  if (updated) {
    return (
      <div>
        <AuthHeader
          title="Password updated"
          description="You can now sign in with your new password."
        />

        <div className="flex flex-col gap-4">
          <FormAlert
            variant="success"
            message="Your password has been updated in this local preview."
          />

          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => onSwitchMode("login")}
          >
            Continue to Sign In
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AuthHeader
        title="Set a new password"
        description="Choose a new password for your DocuLens account."
      />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <PasswordInput
          label="New Password"
          name="password"
          autoComplete="new-password"
          placeholder="Enter a new password"
          hint="Minimum 8 characters"
          value={password}
          disabled={submitting}
          error={touched.password ? errors.password : undefined}
          onChange={(e) => {
            const next = e.target.value;
            setPassword(next);
            if (touched.password) {
              setErrors((prev) => ({
                ...prev,
                password: validatePassword(next, { requireMinLength: true }),
              }));
            }
            if (touched.confirmPassword) {
              setErrors((prev) => ({
                ...prev,
                confirmPassword: validateConfirmPassword(next, confirmPassword),
              }));
            }
          }}
          onBlur={() => {
            setTouched((prev) => ({ ...prev, password: true }));
            setErrors((prev) => ({
              ...prev,
              password: validatePassword(password, { requireMinLength: true }),
            }));
          }}
        />

        <PasswordInput
          label="Confirm Password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Repeat your new password"
          value={confirmPassword}
          disabled={submitting}
          error={touched.confirmPassword ? errors.confirmPassword : undefined}
          onChange={(e) => {
            const next = e.target.value;
            setConfirmPassword(next);
            if (touched.confirmPassword) {
              setErrors((prev) => ({
                ...prev,
                confirmPassword: validateConfirmPassword(password, next),
              }));
            }
          }}
          onBlur={() => {
            setTouched((prev) => ({ ...prev, confirmPassword: true }));
            setErrors((prev) => ({
              ...prev,
              confirmPassword: validateConfirmPassword(password, confirmPassword),
            }));
          }}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          className="mt-1 w-full"
        >
          {submitting ? "Updating password..." : "Update Password"}
        </Button>
      </form>

      <Separator variant="dotted" className="my-5" />

      <p className="type-helper text-center">
        Need a new reset link?{" "}
        <button
          type="button"
          onClick={() => onSwitchMode("forgot-password")}
          className="cursor-pointer font-medium text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink"
        >
          Request reset link
        </button>
      </p>
    </div>
  );
}
