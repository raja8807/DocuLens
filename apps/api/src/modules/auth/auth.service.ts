import type { Session, User } from "@supabase/supabase-js";
import { env } from "../../config/env";
import {
  getSupabaseAdminClient,
  getSupabaseAuthClient,
} from "../../config/supabase";
import type { AuthenticatedUser } from "../../types/auth";
import { AppError } from "../../utils/errors";
import type {
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
  SignupInput,
} from "./auth.schema";

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number;
}

export interface AuthResult {
  user: AuthenticatedUser;
  session: AuthSession | null;
  emailConfirmationRequired?: boolean;
}

export interface SupabaseAuthErrorLike {
  message: string;
  status?: number;
  code?: string;
}

export interface SupabaseClientsProvider {
  getAuthClient: () => {
    auth: {
      signUp: (credentials: { email: string; password: string }) => Promise<{
        data: { user: User | null; session: Session | null };
        error: SupabaseAuthErrorLike | null;
      }>;
      signInWithPassword: (credentials: {
        email: string;
        password: string;
      }) => Promise<{
        data: { user: User | null; session: Session | null };
        error: SupabaseAuthErrorLike | null;
      }>;
      resetPasswordForEmail: (
        email: string,
        options?: { redirectTo?: string },
      ) => Promise<{
        data: unknown;
        error: SupabaseAuthErrorLike | null;
      }>;
    };
  };
  getAdminClient: () => {
    auth: {
      getUser: (jwt?: string) => Promise<{
        data: { user: User | null };
        error: SupabaseAuthErrorLike | null;
      }>;
      admin: {
        signOut: (
          jwt: string,
          scope?: "global" | "local" | "others",
        ) => Promise<{
          data: unknown;
          error: SupabaseAuthErrorLike | null;
        }>;
        updateUserById: (
          uid: string,
          attributes: { password?: string },
        ) => Promise<{
          data: { user: User | null };
          error: SupabaseAuthErrorLike | null;
        }>;
      };
    };
  };
}

function toPublicUser(user: User): AuthenticatedUser {
  return {
    id: user.id,
    email: user.email ?? "",
  };
}

function toAuthSession(session: Session): AuthSession {
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    tokenType: "Bearer",
    expiresIn: session.expires_in,
  };
}

function mapSupabaseAuthError(
  error: SupabaseAuthErrorLike,
  fallbackStatus = 400,
): AppError {
  const code = error.code ?? "";
  const message = error.message.toLowerCase();

  if (code === "user_already_exists" || message.includes("already registered")) {
    return new AppError(
      409,
      "EMAIL_EXISTS",
      "An account with this email already exists.",
    );
  }

  if (
    code === "invalid_credentials" ||
    message.includes("invalid login credentials")
  ) {
    return new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }

  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return new AppError(
      403,
      "EMAIL_NOT_CONFIRMED",
      "Please confirm your email address before signing in.",
    );
  }

  if (code === "weak_password") {
    return new AppError(
      400,
      "WEAK_PASSWORD",
      "Password does not meet security requirements.",
    );
  }

  if (error.status === 429 || code === "over_request_rate_limit") {
    return new AppError(
      429,
      "RATE_LIMITED",
      "Too many authentication requests. Please try again shortly.",
    );
  }

  if (
    error.status === 401 ||
    code === "bad_jwt" ||
    code === "session_not_found" ||
    message.includes("expired") ||
    message.includes("invalid token")
  ) {
    return new AppError(401, "UNAUTHORIZED", "Invalid or expired access token.");
  }

  return new AppError(
    fallbackStatus,
    "AUTH_ERROR",
    "Authentication request could not be completed.",
  );
}

export function createAuthService(clients: SupabaseClientsProvider) {
  return {
    async signup(input: SignupInput): Promise<AuthResult> {
      const authClient = clients.getAuthClient();
      const { data, error } = await authClient.auth.signUp({
        email: input.email,
        password: input.password,
      });

      if (error) {
        throw mapSupabaseAuthError(error, 400);
      }

      if (!data.user) {
        throw new AppError(
          500,
          "AUTH_ERROR",
          "Account could not be created.",
        );
      }

      return {
        user: toPublicUser(data.user),
        session: data.session ? toAuthSession(data.session) : null,
        ...(data.session ? {} : { emailConfirmationRequired: true }),
      };
    },

    async login(input: LoginInput): Promise<AuthResult> {
      const authClient = clients.getAuthClient();
      const { data, error } = await authClient.auth.signInWithPassword({
        email: input.email,
        password: input.password,
      });

      if (error) {
        throw mapSupabaseAuthError(error, 401);
      }

      if (!data.user || !data.session) {
        throw new AppError(
          401,
          "INVALID_CREDENTIALS",
          "Invalid email or password.",
        );
      }

      return {
        user: toPublicUser(data.user),
        session: toAuthSession(data.session),
      };
    },

    async forgotPassword(input: ForgotPasswordInput): Promise<void> {
      const authClient = clients.getAuthClient();
      const redirectTo = `${env.frontendUrl.replace(/\/$/, "")}/auth?mode=reset-password`;
      const { error } = await authClient.auth.resetPasswordForEmail(
        input.email,
        { redirectTo },
      );

      if (error) {
        const mapped = mapSupabaseAuthError(error, 400);
        if (mapped.statusCode === 429) {
          throw mapped;
        }
      }
    },

    async resetPassword(
      input: ResetPasswordInput & { bearerToken?: string },
    ): Promise<void> {
      const token = input.bearerToken ?? input.token;
      if (!token) {
        throw new AppError(
          400,
          "RESET_TOKEN_REQUIRED",
          "A valid reset token or authenticated session is required.",
        );
      }

      const adminClient = clients.getAdminClient();
      const { data: userData, error: userError } =
        await adminClient.auth.getUser(token);

      if (userError || !userData.user) {
        throw new AppError(
          401,
          "UNAUTHORIZED",
          "Invalid or expired password reset token.",
        );
      }

      const { error: updateError } = await adminClient.auth.admin.updateUserById(
        userData.user.id,
        { password: input.password },
      );

      if (updateError) {
        throw mapSupabaseAuthError(updateError, 400);
      }
    },

    async logout(accessToken: string): Promise<void> {
      const adminClient = clients.getAdminClient();
      const { error } = await adminClient.auth.admin.signOut(
        accessToken,
        "global",
      );

      if (error) {
        throw mapSupabaseAuthError(error, 401);
      }
    },

    async verifyAccessToken(accessToken: string): Promise<AuthenticatedUser> {
      const adminClient = clients.getAdminClient();
      const { data, error } = await adminClient.auth.getUser(accessToken);

      if (error || !data.user) {
        throw new AppError(
          401,
          "UNAUTHORIZED",
          "Invalid or expired access token.",
        );
      }

      return toPublicUser(data.user);
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;

export const authService = createAuthService({
  getAuthClient: getSupabaseAuthClient,
  getAdminClient: getSupabaseAdminClient,
});
