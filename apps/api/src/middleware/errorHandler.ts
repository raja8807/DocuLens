import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { AppError } from "../utils/errors";
import { sendError } from "../utils/response";

function formatZodIssues(error: ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const field = issue.path.length > 0 ? issue.path.join(".") : "body";
    if (!details[field]) {
      details[field] = [];
    }
    details[field].push(issue.message);
  }

  return details;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Request validation failed.",
      formatZodIssues(err),
    );
    return;
  }

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      sendError(
        res,
        413,
        "FILE_TOO_LARGE",
        "Uploaded file exceeds the maximum allowed size.",
      );
      return;
    }

    sendError(res, 400, "UPLOAD_ERROR", "Invalid file upload request.");
    return;
  }

  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof SyntaxError && "status" in err && err.status === 400) {
    sendError(res, 400, "INVALID_JSON", "Malformed JSON request body.");
    return;
  }

  sendError(res, 500, "INTERNAL_ERROR", "An unexpected error occurred.");
}
