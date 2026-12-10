import type { NextFunction, Request, Response } from "express";
import { authService } from "../modules/auth/auth.service";
import { AppError } from "../utils/errors";

export function extractBearerToken(header: string | undefined): string | undefined {
  if (!header) return undefined;
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return undefined;
  return token;
}

export function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    next(new AppError(401, "UNAUTHORIZED", "Missing or invalid authorization header."));
    return;
  }

  try {
    const user = authService.verifyAccessToken(token);
    req.user = user;
    req.accessToken = token;
    next();
  } catch (error) {
    next(error);
  }
}
