import { Router } from "express";
import { createRequireAuth } from "../../middleware/requireAuth";
import { validateBody } from "../../middleware/validate";
import { createAuthController } from "./auth.controller";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "./auth.schema";
import { authService, type AuthService } from "./auth.service";

export function createAuthRouter(service: AuthService = authService): Router {
  const router = Router();
  const controller = createAuthController(service);
  const requireAuth = createRequireAuth(service);

  router.post("/signup", validateBody(signupSchema), controller.signup);
  router.post("/login", validateBody(loginSchema), controller.login);
  router.post(
    "/forgot-password",
    validateBody(forgotPasswordSchema),
    controller.forgotPassword,
  );
  router.post(
    "/reset-password",
    validateBody(resetPasswordSchema),
    controller.resetPassword,
  );
  router.post("/logout", requireAuth, controller.logout);
  router.get("/me", requireAuth, controller.me);

  return router;
}

export const authRouter = createAuthRouter(authService);
