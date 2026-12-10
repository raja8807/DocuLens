import type { Request, Response } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import {
  processingService,
  type ProcessingService,
} from "./processing.service";

function getAuthenticatedUserId(req: Request): string {
  if (!req.user?.id) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required.");
  }
  return req.user.id;
}

function getDocumentIdParam(req: Request): string {
  const raw = req.params.id;
  return Array.isArray(raw) ? raw[0] : raw;
}

export function createProcessingController(
  service: ProcessingService = processingService,
) {
  return {
    async trigger(req: Request, res: Response): Promise<void> {
      const userId = getAuthenticatedUserId(req);
      const document = await service.triggerProcessing(
        userId,
        getDocumentIdParam(req),
      );

      sendSuccess(res, 202, {
        message: "Document processing started.",
        data: { document },
      });
    },

    async getContent(req: Request, res: Response): Promise<void> {
      const userId = getAuthenticatedUserId(req);
      const result = await service.getExtractedContent(
        userId,
        getDocumentIdParam(req),
      );

      sendSuccess(res, 200, {
        data: result,
      });
    },
  };
}
