import type { Request, Response } from "express";
import { extractBearerToken } from "../../middleware/requireAuth";
import { sendSuccess } from "../../utils/response";
import type {
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
  SignupInput,
} from "./auth.schema";
import { authService } from "./auth.service";

export const authController = {
  signup(req: Request, res: Response): void {
    const input = req.body as SignupInput;
    const result = authService.signup(input);
    sendSuccess(res, 201, {
      message: "Account created successfully.",
      data: result,
    });
  },

  login(req: Request, res: Response): void {
    const input = req.body as LoginInput;
    const result = authService.login(input);
    sendSuccess(res, 200, {
      message: "Signed in successfully.",
      data: result,
    });
  },

  forgotPassword(req: Request, res: Response): void {
    const input = req.body as ForgotPasswordInput;
    authService.forgotPassword(input);
    sendSuccess(res, 200, {
      message: "If an account exists for that email, a password reset link has been sent.",
    });
  },

  resetPassword(req: Request, res: Response): void {
    const input = req.body as ResetPasswordInput;
    const bearerToken = extractBearerToken(req.headers.authorization);
    authService.resetPassword({ ...input, bearerToken });
    sendSuccess(res, 200, {
      message: "Password has been reset successfully.",
    });
  },

  logout(req: Request, res: Response): void {
    if (req.accessToken) {
      authService.logout(req.accessToken);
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
