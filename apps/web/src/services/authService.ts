import { apiRequest } from "@/lib/apiClient";
import type { AuthResult, AuthUser } from "@/types/auth";

export const authService = {
  async signup(input: {
    email: string;
    password: string;
  }): Promise<{ message?: string; data: AuthResult }> {
    return apiRequest<AuthResult>("/api/auth/signup", {
      method: "POST",
      body: input,
      token: null,
    });
  },

  async login(input: {
    email: string;
    password: string;
  }): Promise<{ message?: string; data: AuthResult }> {
    return apiRequest<AuthResult>("/api/auth/login", {
      method: "POST",
      body: input,
      token: null,
    });
  },

  async forgotPassword(input: {
    email: string;
  }): Promise<{ message?: string }> {
    const res = await apiRequest<undefined>("/api/auth/forgot-password", {
      method: "POST",
      body: input,
      token: null,
    });
    return { message: res.message };
  },

  async resetPassword(input: {
    password: string;
    token?: string;
  }): Promise<{ message?: string }> {
    const res = await apiRequest<undefined>("/api/auth/reset-password", {
      method: "POST",
      body: input.token ? { password: input.password, token: input.token } : { password: input.password },
      token: input.token ?? undefined,
    });
    return { message: res.message };
  },

  async logout(): Promise<void> {
    await apiRequest<undefined>("/api/auth/logout", {
      method: "POST",
    });
  },

  async getMe(): Promise<AuthUser> {
    const res = await apiRequest<{ user: AuthUser }>("/api/auth/me");
    return res.data.user;
  },
};
