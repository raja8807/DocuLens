import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it } from "node:test";
import type { Session, User } from "@supabase/supabase-js";
import { createApp } from "../src/app";
import {
  createAuthService,
  type SupabaseAuthErrorLike,
  type SupabaseClientsProvider,
} from "../src/modules/auth/auth.service";

interface JsonResult {
  status: number;
  body: {
    success: boolean;
    message?: string;
    data?: Record<string, unknown>;
    error?: {
      code: string;
      message: string;
      details?: Record<string, string[]>;
    };
  };
}

interface MockRecord {
  user: User;
  password: string;
  confirmed: boolean;
}

function createMockSupabaseProvider() {
  const usersByEmail = new Map<string, MockRecord>();
  const usersById = new Map<string, MockRecord>();
  const activeTokens = new Map<string, string>();
  const expiredTokens = new Set<string>();
  let requireEmailConfirmation = false;
  let lastRedirectTo: string | undefined;

  const makeSession = (user: User): Session => {
    const token = `sb-access-${randomUUID()}`;
    activeTokens.set(token, user.id);
    return {
      access_token: token,
      refresh_token: `sb-refresh-${randomUUID()}`,
      expires_in: 3600,
      token_type: "bearer",
      user,
    };
  };

  const provider: SupabaseClientsProvider = {
    getAuthClient: () => ({
      auth: {
        async signUp({ email, password }) {
          if (usersByEmail.has(email)) {
            return {
              data: { user: null, session: null },
              error: {
                message: "User already registered",
                code: "user_already_exists",
                status: 422,
              } satisfies SupabaseAuthErrorLike,
            };
          }

          const user = {
            id: randomUUID(),
            email,
            app_metadata: {},
            user_metadata: {},
            aud: "authenticated",
            created_at: new Date().toISOString(),
          } as User;

          const record: MockRecord = {
            user,
            password,
            confirmed: !requireEmailConfirmation,
          };
          usersByEmail.set(email, record);
          usersById.set(user.id, record);

          return {
            data: {
              user,
              session: requireEmailConfirmation ? null : makeSession(user),
            },
            error: null,
          };
        },

        async signInWithPassword({ email, password }) {
          const record = usersByEmail.get(email);
          if (!record || record.password !== password) {
            return {
              data: { user: null, session: null },
              error: {
                message: "Invalid login credentials",
                code: "invalid_credentials",
                status: 400,
              },
            };
          }

          if (!record.confirmed) {
            return {
              data: { user: null, session: null },
              error: {
                message: "Email not confirmed",
                code: "email_not_confirmed",
                status: 400,
              },
            };
          }

          return {
            data: { user: record.user, session: makeSession(record.user) },
            error: null,
          };
        },

        async resetPasswordForEmail(email, options) {
          lastRedirectTo = options?.redirectTo;
          if (usersByEmail.has(email)) {
            return { data: {}, error: null };
          }
          return { data: {}, error: null };
        },
      },
    }),

    getAdminClient: () => ({
      auth: {
        async getUser(jwt) {
          if (!jwt || expiredTokens.has(jwt)) {
            return {
              data: { user: null },
              error: {
                message: "JWT expired",
                code: "bad_jwt",
                status: 401,
              },
            };
          }

          const userId = activeTokens.get(jwt);
          if (!userId) {
            return {
              data: { user: null },
              error: {
                message: "Invalid token",
                code: "bad_jwt",
                status: 401,
              },
            };
          }

          const record = usersById.get(userId);
          return {
            data: { user: record?.user ?? null },
            error: record ? null : { message: "User not found", status: 401 },
          };
        },

        admin: {
          async signOut(jwt) {
            activeTokens.delete(jwt);
            return { data: null, error: null };
          },

          async updateUserById(uid, attributes) {
            const record = usersById.get(uid);
            if (!record) {
              return {
                data: { user: null },
                error: { message: "User not found", status: 404 },
              };
            }
            if (attributes.password) {
              record.password = attributes.password;
            }
            return { data: { user: record.user }, error: null };
          },
        },
      },
    }),
  };

  return {
    provider,
    reset() {
      usersByEmail.clear();
      usersById.clear();
      activeTokens.clear();
      expiredTokens.clear();
      requireEmailConfirmation = false;
      lastRedirectTo = undefined;
    },
    setRequireEmailConfirmation(value: boolean) {
      requireEmailConfirmation = value;
    },
    markTokenExpired(token: string) {
      activeTokens.delete(token);
      expiredTokens.add(token);
    },
    getLastRedirectTo() {
      return lastRedirectTo;
    },
  };
}

const mockSupabase = createMockSupabaseProvider();
let server: Server;
let baseUrl: string;

async function request(
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
): Promise<JsonResult> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const body = (await response.json()) as JsonResult["body"];
  return { status: response.status, body };
}

describe("Supabase Auth API integration", () => {
  before(async () => {
    const service = createAuthService(mockSupabase.provider);
    const app = createApp({ authService: service });
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  beforeEach(() => {
    mockSupabase.reset();
  });

  it("POST /api/auth/signup registers a user, handles email confirmation, and maps duplicate errors", async () => {
    const res = await request("/api/auth/signup", {
      method: "POST",
      body: { email: "Ada@Example.com", password: "password123" },
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    const user = res.body.data?.user as { id: string; email: string };
    const session = res.body.data?.session as { accessToken: string; tokenType: string };
    assert.equal(user.email, "ada@example.com");
    assert.ok(session.accessToken);
    assert.equal(session.tokenType, "Bearer");

    const dup = await request("/api/auth/signup", {
      method: "POST",
      body: { email: "ada@example.com", password: "password123" },
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.error?.code, "EMAIL_EXISTS");

    mockSupabase.setRequireEmailConfirmation(true);
    const pending = await request("/api/auth/signup", {
      method: "POST",
      body: { email: "confirm@example.com", password: "password123" },
    });
    assert.equal(pending.status, 201);
    assert.equal(pending.body.data?.session, null);
    assert.equal(pending.body.data?.emailConfirmationRequired, true);
  });

  it("POST /api/auth/login validates credentials and maps unconfirmed/invalid errors", async () => {
    await request("/api/auth/signup", {
      method: "POST",
      body: { email: "ada@example.com", password: "password123" },
    });

    const ok = await request("/api/auth/login", {
      method: "POST",
      body: { email: "ada@example.com", password: "password123" },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.success, true);

    const invalid = await request("/api/auth/login", {
      method: "POST",
      body: { email: "ada@example.com", password: "wrong-password" },
    });
    assert.equal(invalid.status, 401);
    assert.equal(invalid.body.error?.code, "INVALID_CREDENTIALS");

    mockSupabase.setRequireEmailConfirmation(true);
    await request("/api/auth/signup", {
      method: "POST",
      body: { email: "pending@example.com", password: "password123" },
    });
    const unconfirmed = await request("/api/auth/login", {
      method: "POST",
      body: { email: "pending@example.com", password: "password123" },
    });
    assert.equal(unconfirmed.status, 403);
    assert.equal(unconfirmed.body.error?.code, "EMAIL_NOT_CONFIRMED");
  });

  it("GET /api/auth/me and POST /api/auth/logout enforce Supabase token verification", async () => {
    const missing = await request("/api/auth/me");
    assert.equal(missing.status, 401);

    const invalid = await request("/api/auth/me", { token: "invalid-jwt" });
    assert.equal(invalid.status, 401);
    assert.equal(invalid.body.error?.code, "UNAUTHORIZED");

    const signup = await request("/api/auth/signup", {
      method: "POST",
      body: { email: "ada@example.com", password: "password123" },
    });
    const token = (signup.body.data?.session as { accessToken: string }).accessToken;

    const me = await request("/api/auth/me", { token });
    assert.equal(me.status, 200);
    assert.equal((me.body.data?.user as { email: string }).email, "ada@example.com");

    const logout = await request("/api/auth/logout", { method: "POST", token });
    assert.equal(logout.status, 200);

    const afterLogout = await request("/api/auth/me", { token });
    assert.equal(afterLogout.status, 401);

    const signup2 = await request("/api/auth/signup", {
      method: "POST",
      body: { email: "expired@example.com", password: "password123" },
    });
    const expiredToken = (signup2.body.data?.session as { accessToken: string }).accessToken;
    mockSupabase.markTokenExpired(expiredToken);

    const expiredRes = await request("/api/auth/me", { token: expiredToken });
    assert.equal(expiredRes.status, 401);
    assert.equal(expiredRes.body.error?.code, "UNAUTHORIZED");
  });

  it("POST /api/auth/forgot-password and POST /api/auth/reset-password handle reset flows", async () => {
    const signup = await request("/api/auth/signup", {
      method: "POST",
      body: { email: "ada@example.com", password: "oldpassword123" },
    });
    const token = (signup.body.data?.session as { accessToken: string }).accessToken;

    const forgot = await request("/api/auth/forgot-password", {
      method: "POST",
      body: { email: "ada@example.com" },
    });
    assert.equal(forgot.status, 200);
    assert.ok(mockSupabase.getLastRedirectTo()?.endsWith("/auth?mode=reset-password"));

    const missingToken = await request("/api/auth/reset-password", {
      method: "POST",
      body: { password: "newpassword123" },
    });
    assert.equal(missingToken.status, 400);
    assert.equal(missingToken.body.error?.code, "RESET_TOKEN_REQUIRED");

    const badToken = await request("/api/auth/reset-password", {
      method: "POST",
      body: { token: "bad-reset-token", password: "newpassword123" },
    });
    assert.equal(badToken.status, 401);
    assert.equal(badToken.body.error?.code, "UNAUTHORIZED");

    const resetOk = await request("/api/auth/reset-password", {
      method: "POST",
      token,
      body: { password: "newpassword123" },
    });
    assert.equal(resetOk.status, 200);
    assert.equal(resetOk.body.success, true);

    const oldLogin = await request("/api/auth/login", {
      method: "POST",
      body: { email: "ada@example.com", password: "oldpassword123" },
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await request("/api/auth/login", {
      method: "POST",
      body: { email: "ada@example.com", password: "newpassword123" },
    });
    assert.equal(newLogin.status, 200);
  });
});
