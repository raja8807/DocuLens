import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFoundHandler";
import { createAuthRouter } from "./modules/auth/auth.routes";
import { authService, type AuthService } from "./modules/auth/auth.service";
import { sendSuccess } from "./utils/response";

export interface CreateAppOptions {
  authService?: AuthService;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();

  app.use(helmet());

  app.use(
    cors({
      origin: env.frontendUrl,
    }),
  );

  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    sendSuccess(res, 200, {
      message: "DocuLens API is running",
    });
  });

  app.use("/api/auth", createAuthRouter(options.authService ?? authService));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
