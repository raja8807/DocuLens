import type { Request, Response } from "express";
import { extractBearerToken } from "../../middleware/requireAuth";
import { sendSuccess } from "../../utils/response";
import type {
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
  SignupInput,
} from "./auth.schema";
import { authService, type AuthService } from "./auth.service";

export function createAuthController(service: AuthService = authService) {
  return {
    async signup(req: Request, res: Response): Promise<void> {
      const input = req.body as SignupInput;
      const result = await service.signup(input);
      sendSuccess(res, 201, {
        message: result.emailConfirmationRequired
          ? "Account created. Please check your email to confirm your address."
          : "Account created successfully.",
        data: result,
      });
    },

    async login(req: Request, res: Response): Promise<void> {
      const input = req.body as LoginInput;
      const result = await service.login(input);
      sendSuccess(res, 200, {
        message: "Signed in successfully.",
        data: result,
      });
    },

    async forgotPassword(req: Request, res: Response): Promise<void> {
      const input = req.body as ForgotPasswordInput;
      await service.forgotPassword(input);
      sendSuccess(res, 200, {
        message:
          "If an account exists for that email, a password reset link has been sent.",
      });
    },

    async resetPassword(req: Request, res: Response): Promise<void> {
      const input = req.body as ResetPasswordInput;
      const bearerToken = extractBearerToken(req.headers.authorization);
      await service.resetPassword({ ...input, bearerToken });
      sendSuccess(res, 200, {
        message: "Password has been reset successfully.",
      });
    },

    async logout(req: Request, res: Response): Promise<void> {
      if (req.accessToken) {
        await service.logout(req.accessToken);
      }
      sendSuccess(res, 200, {
        message: "Signed out successfully.",
      });
    },

    me(req: Request, res: Response): void {
      sendSuccess(res, 200, {
        data: { user: req.user },
      });
    },
  };
}

export const authController = createAuthController(authService);
