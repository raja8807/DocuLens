import type { Request, Response } from "express";
import { AppError } from "../../utils/errors";
import { sendSuccess } from "../../utils/response";
import type { ListDocumentsQuery, RenameDocumentInput } from "./documents.schema";
import {
  documentsService,
  type DocumentsService,
  type UploadedFileInput,
} from "./documents.service";

function collectUploadedFiles(req: Request): UploadedFileInput[] {
  if (req.file) {
    return [req.file];
  }

  if (Array.isArray(req.files)) {
    return req.files;
  }

  if (req.files && typeof req.files === "object") {
    const single = req.files.file ?? [];
    const multiple = req.files.files ?? [];
    return [...single, ...multiple];
  }

  return [];
}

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

export function createDocumentsController(
  service: DocumentsService = documentsService,
) {
  return {
    async upload(req: Request, res: Response): Promise<void> {
      const userId = getAuthenticatedUserId(req);
      const files = collectUploadedFiles(req);
      const documents = await service.upload(userId, files);

      sendSuccess(res, 201, {
        message: `${documents.length} document${documents.length === 1 ? "" : "s"} uploaded successfully.`,
        data: { documents },
      });
    },

    async list(req: Request, res: Response): Promise<void> {
      const userId = getAuthenticatedUserId(req);
      const query = res.locals.validatedQuery as ListDocumentsQuery;
      const documents = await service.list(userId, query);

      sendSuccess(res, 200, {
        data: { documents },
      });
    },

    async getById(req: Request, res: Response): Promise<void> {
      const userId = getAuthenticatedUserId(req);
      const document = await service.getById(userId, getDocumentIdParam(req));

      sendSuccess(res, 200, {
        data: { document },
      });
    },

    async getSignedUrl(req: Request, res: Response): Promise<void> {
      const userId = getAuthenticatedUserId(req);
      const result = await service.getSignedUrl(userId, getDocumentIdParam(req));

      sendSuccess(res, 200, {
        data: result,
      });
    },

    async rename(req: Request, res: Response): Promise<void> {
      const userId = getAuthenticatedUserId(req);
      const input = req.body as RenameDocumentInput;
      const document = await service.rename(
        userId,
        getDocumentIdParam(req),
        input.name,
      );

      sendSuccess(res, 200, {
        message: "Document renamed successfully.",
        data: { document },
      });
    },

    async remove(req: Request, res: Response): Promise<void> {
      const userId = getAuthenticatedUserId(req);
      await service.remove(userId, getDocumentIdParam(req));

      sendSuccess(res, 200, {
        message: "Document deleted successfully.",
      });
    },
  };
}
