import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it } from "node:test";
import { createApp } from "../src/app";
import { authService, resetMockAuthStore } from "../src/modules/auth/auth.service";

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

describe("Auth API endpoints", () => {
  before(async () => {
    const app = createApp();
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
    resetMockAuthStore();
  });

  it("POST /api/auth/signup registers a user and returns a session", async () => {
    const res = await request("/api/auth/signup", {
      method: "POST",
      body: {
        name: "Ada Lovelace",
        email: "Ada@Example.com",
        password: "password123",
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);

    const user = res.body.data?.user as { id: string; name: string; email: string };
    const session = res.body.data?.session as { accessToken: string; tokenType: string };
    assert.equal(user.name, "Ada Lovelace");
    assert.equal(user.email, "ada@example.com");
    assert.ok(user.id);
    assert.equal(session.tokenType, "Bearer");
    assert.ok(session.accessToken);
  });

  it("POST /api/auth/signup rejects duplicate email and invalid input", async () => {
    await request("/api/auth/signup", {
      method: "POST",
      body: { name: "Ada", email: "ada@example.com", password: "password123" },
    });

    const dup = await request("/api/auth/signup", {
      method: "POST",
      body: { name: "Ada 2", email: "ada@example.com", password: "password123" },
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.error?.code, "EMAIL_EXISTS");

    const invalid = await request("/api/auth/signup", {
      method: "POST",
      body: { name: "A", email: "not-an-email", password: "short" },
    });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.error?.code, "VALIDATION_ERROR");
    assert.ok(invalid.body.error?.details?.name);
    assert.ok(invalid.body.error?.details?.email);
    assert.ok(invalid.body.error?.details?.password);
  });

  it("POST /api/auth/login authenticates valid credentials and rejects invalid ones", async () => {
    await request("/api/auth/signup", {
      method: "POST",
      body: { name: "Ada", email: "ada@example.com", password: "password123" },
    });

    const ok = await request("/api/auth/login", {
      method: "POST",
      body: { email: "ada@example.com", password: "password123" },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.success, true);

    const wrongPassword = await request("/api/auth/login", {
      method: "POST",
      body: { email: "ada@example.com", password: "wrong-password" },
    });
    assert.equal(wrongPassword.status, 401);
    assert.equal(wrongPassword.body.error?.code, "INVALID_CREDENTIALS");

    const unknownUser = await request("/api/auth/login", {
      method: "POST",
      body: { email: "nobody@example.com", password: "password123" },
    });
    assert.equal(unknownUser.status, 401);
    assert.equal(unknownUser.body.error?.code, "INVALID_CREDENTIALS");
  });

  it("GET /api/auth/me requires valid Bearer token and POST /api/auth/logout revokes it", async () => {
    const unauth = await request("/api/auth/me");
    assert.equal(unauth.status, 401);
    assert.equal(unauth.body.error?.code, "UNAUTHORIZED");

    const signup = await request("/api/auth/signup", {
      method: "POST",
      body: { name: "Ada", email: "ada@example.com", password: "password123" },
    });
    const token = (signup.body.data?.session as { accessToken: string }).accessToken;

    const me = await request("/api/auth/me", { token });
    assert.equal(me.status, 200);
    assert.equal((me.body.data?.user as { email: string }).email, "ada@example.com");

    const logout = await request("/api/auth/logout", { method: "POST", token });
    assert.equal(logout.status, 200);
    assert.equal(logout.body.success, true);

    const afterLogout = await request("/api/auth/me", { token });
    assert.equal(afterLogout.status, 401);
  });

  it("POST /api/auth/forgot-password and POST /api/auth/reset-password update password", async () => {
    await request("/api/auth/signup", {
      method: "POST",
      body: { name: "Ada", email: "ada@example.com", password: "oldpassword123" },
    });

    const unknownForgot = await request("/api/auth/forgot-password", {
      method: "POST",
      body: { email: "unknown@example.com" },
    });
    assert.equal(unknownForgot.status, 200);
    assert.equal(unknownForgot.body.success, true);

    const knownForgot = await request("/api/auth/forgot-password", {
      method: "POST",
      body: { email: "ada@example.com" },
    });
    assert.equal(knownForgot.status, 200);

    const { resetToken } = authService.forgotPassword({ email: "ada@example.com" });
    assert.ok(resetToken);

    const badReset = await request("/api/auth/reset-password", {
      method: "POST",
      body: { token: "invalid-token", password: "newpassword123" },
    });
    assert.equal(badReset.status, 400);
    assert.equal(badReset.body.error?.code, "INVALID_RESET_TOKEN");

    const goodReset = await request("/api/auth/reset-password", {
      method: "POST",
      body: { token: resetToken, password: "newpassword123" },
    });
    assert.equal(goodReset.status, 200);
    assert.equal(goodReset.body.success, true);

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
