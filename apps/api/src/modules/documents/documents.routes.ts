import { Router } from "express";
import multer from "multer";
import { createRequireAuth } from "../../middleware/requireAuth";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../middleware/validate";
import { authService, type AuthService } from "../auth/auth.service";
import { createDocumentsController } from "./documents.controller";
import {
  documentIdParamSchema,
  listDocumentsQuerySchema,
  renameDocumentSchema,
} from "./documents.schema";
import {
  documentsService,
  MAX_PDF_SIZE_BYTES,
  MAX_UPLOAD_FILES,
  type DocumentsService,
} from "./documents.service";

export function createDocumentsRouter(options?: {
  authService?: AuthService;
  documentsService?: DocumentsService;
  maxFileSizeBytes?: number;
}): Router {
  const router = Router();
  const requireAuth = createRequireAuth(options?.authService ?? authService);
  const controller = createDocumentsController(
    options?.documentsService ?? documentsService,
  );

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: options?.maxFileSizeBytes ?? MAX_PDF_SIZE_BYTES,
      files: MAX_UPLOAD_FILES,
    },
  });

  router.use(requireAuth);

  router.post(
    "/upload",
    upload.fields([
      { name: "file", maxCount: 1 },
      { name: "files", maxCount: MAX_UPLOAD_FILES },
    ]),
    controller.upload,
  );

  router.get("/", validateQuery(listDocumentsQuerySchema), controller.list);

  router.get("/:id", validateParams(documentIdParamSchema), controller.getById);

  router.get(
    "/:id/url",
    validateParams(documentIdParamSchema),
    controller.getSignedUrl,
  );

  router.patch(
    "/:id",
    validateParams(documentIdParamSchema),
    validateBody(renameDocumentSchema),
    controller.rename,
  );

  router.delete("/:id", validateParams(documentIdParamSchema), controller.remove);

  return router;
}

export const documentsRouter = createDocumentsRouter();
