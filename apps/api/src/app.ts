import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFoundHandler";
import { authRouter } from "./modules/auth/auth.routes";
import { sendSuccess } from "./utils/response";

export function createApp() {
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

  app.use("/api/auth", authRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
