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
    upload(req: Request, res: Response): void {
      const userId = getAuthenticatedUserId(req);
      const files = collectUploadedFiles(req);
      const documents = service.upload(userId, files);

      sendSuccess(res, 201, {
        message: `${documents.length} document${documents.length === 1 ? "" : "s"} uploaded successfully.`,
        data: { documents },
      });
    },

    list(req: Request, res: Response): void {
      const userId = getAuthenticatedUserId(req);
      const query = res.locals.validatedQuery as ListDocumentsQuery;
      const documents = service.list(userId, query);

      sendSuccess(res, 200, {
        data: { documents },
      });
    },

    getById(req: Request, res: Response): void {
      const userId = getAuthenticatedUserId(req);
      const document = service.getById(userId, getDocumentIdParam(req));

      sendSuccess(res, 200, {
        data: { document },
      });
    },

    rename(req: Request, res: Response): void {
      const userId = getAuthenticatedUserId(req);
      const input = req.body as RenameDocumentInput;
      const document = service.rename(userId, getDocumentIdParam(req), input.name);

      sendSuccess(res, 200, {
        message: "Document renamed successfully.",
        data: { document },
      });
    },

    remove(req: Request, res: Response): void {
      const userId = getAuthenticatedUserId(req);
      service.remove(userId, getDocumentIdParam(req));

      sendSuccess(res, 200, {
        message: "Document deleted successfully.",
      });
    },
  };
}
