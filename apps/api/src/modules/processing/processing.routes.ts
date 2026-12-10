import { Router } from "express";
import { createRequireAuth } from "../../middleware/requireAuth";
import { validateParams } from "../../middleware/validate";
import { authService, type AuthService } from "../auth/auth.service";
import { documentIdParamSchema } from "../documents/documents.schema";
import { createProcessingController } from "./processing.controller";
import {
  processingService,
  type ProcessingService,
} from "./processing.service";

export function createProcessingRouter(options?: {
  authService?: AuthService;
  processingService?: ProcessingService;
}): Router {
  const router = Router();
  const requireAuth = createRequireAuth(options?.authService ?? authService);
  const controller = createProcessingController(
    options?.processingService ?? processingService,
  );

  router.use(requireAuth);

  router.post(
    "/:id/process",
    validateParams(documentIdParamSchema),
    controller.trigger,
  );

  router.get(
    "/:id/content",
    validateParams(documentIdParamSchema),
    controller.getContent,
  );

  return router;
}

export const processingRouter = createProcessingRouter();
