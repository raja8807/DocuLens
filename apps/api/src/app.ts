import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFoundHandler";
import { createAuthRouter } from "./modules/auth/auth.routes";
import { authService, type AuthService } from "./modules/auth/auth.service";
import { createDocumentsRouter } from "./modules/documents/documents.routes";
import {
  documentsService,
  type DocumentsService,
} from "./modules/documents/documents.service";
import { createProcessingRouter } from "./modules/processing/processing.routes";
import {
  processingService,
  type ProcessingService,
} from "./modules/processing/processing.service";
import { sendSuccess } from "./utils/response";

export interface CreateAppOptions {
  authService?: AuthService;
  documentsService?: DocumentsService;
  processingService?: ProcessingService;
  maxUploadFileSizeBytes?: number;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  const activeAuthService = options.authService ?? authService;
  const activeDocumentsService = options.documentsService ?? documentsService;
  const activeProcessingService =
    options.processingService ?? processingService;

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

  app.use("/api/auth", createAuthRouter(activeAuthService));
  app.use(
    "/api/documents",
    createProcessingRouter({
      authService: activeAuthService,
      processingService: activeProcessingService,
    }),
  );
  app.use(
    "/api/documents",
    createDocumentsRouter({
      authService: activeAuthService,
      documentsService: activeDocumentsService,
      maxFileSizeBytes: options.maxUploadFileSizeBytes,
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
