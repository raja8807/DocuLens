import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import type { AuthenticatedUser } from "../../types/auth";
import { AppError } from "../../utils/errors";
import type {
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
  SignupInput,
} from "./auth.schema";

interface StoredUser extends AuthenticatedUser {
  passwordHash: string;
}

export interface AuthSession {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
}

export interface AuthResult {
  user: AuthenticatedUser;
  session: AuthSession;
}

const SESSION_TTL_SECONDS = 3600;

const usersByEmail = new Map<string, StoredUser>();
const usersById = new Map<string, StoredUser>();
const sessions = new Map<string, string>();
const resetTokens = new Map<string, string>();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

function toPublicUser(user: StoredUser): AuthenticatedUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

function issueSession(userId: string): AuthSession {
  const accessToken = randomBytes(32).toString("hex");
  sessions.set(accessToken, userId);
  return {
    accessToken,
    tokenType: "Bearer",
    expiresIn: SESSION_TTL_SECONDS,
  };
}

export const authService = {
  signup(input: SignupInput): AuthResult {
    if (usersByEmail.has(input.email)) {
      throw new AppError(
        409,
        "EMAIL_EXISTS",
        "An account with this email already exists.",
      );
    }

    const user: StoredUser = {
      id: randomUUID(),
      name: input.name,
      email: input.email,
      passwordHash: hashPassword(input.password),
    };

    usersByEmail.set(user.email, user);
    usersById.set(user.id, user);

    return {
      user: toPublicUser(user),
      session: issueSession(user.id),
    };
  },

  login(input: LoginInput): AuthResult {
    const user = usersByEmail.get(input.email);
    if (!user || !verifyPassword(input.password, user.passwordHash)) {
      throw new AppError(
        401,
        "INVALID_CREDENTIALS",
        "Invalid email or password.",
      );
    }

    return {
      user: toPublicUser(user),
      session: issueSession(user.id),
    };
  },

  forgotPassword(input: ForgotPasswordInput): { resetToken?: string } {
    const user = usersByEmail.get(input.email);
    if (!user) {
      return {};
    }

    const token = randomBytes(24).toString("hex");
    resetTokens.set(token, user.id);
    return { resetToken: token };
  },

  resetPassword(input: ResetPasswordInput & { bearerToken?: string }): void {
    let userId: string | undefined;

    if (input.token) {
      userId = resetTokens.get(input.token);
      if (!userId) {
        throw new AppError(
          400,
          "INVALID_RESET_TOKEN",
          "Password reset token is invalid or expired.",
        );
      }
      resetTokens.delete(input.token);
    } else if (input.bearerToken) {
      userId = sessions.get(input.bearerToken);
      if (!userId) {
        throw new AppError(
          401,
          "UNAUTHORIZED",
          "Authentication required to reset password.",
        );
      }
    } else {
      throw new AppError(
        400,
        "RESET_TOKEN_REQUIRED",
        "A valid reset token or authenticated session is required.",
      );
    }

    const user = usersById.get(userId);
    if (!user) {
      throw new AppError(
        400,
        "INVALID_RESET_TOKEN",
        "Password reset token is invalid or expired.",
      );
    }

    user.passwordHash = hashPassword(input.password);
  },

  logout(accessToken: string): void {
    sessions.delete(accessToken);
  },

  verifyAccessToken(accessToken: string): AuthenticatedUser {
    const userId = sessions.get(accessToken);
    if (!userId) {
      throw new AppError(401, "UNAUTHORIZED", "Invalid or expired access token.");
    }

    const user = usersById.get(userId);
    if (!user) {
      sessions.delete(accessToken);
      throw new AppError(401, "UNAUTHORIZED", "Invalid or expired access token.");
    }

    return toPublicUser(user);
  },
};

export function resetMockAuthStore(): void {
  usersByEmail.clear();
  usersById.clear();
  sessions.clear();
  resetTokens.clear();
}
