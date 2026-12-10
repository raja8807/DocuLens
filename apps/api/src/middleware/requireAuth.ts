import type { NextFunction, Request, Response } from "express";
import { authService, type AuthService } from "../modules/auth/auth.service";
import { AppError } from "../utils/errors";

export function extractBearerToken(header: string | undefined): string | undefined {
  if (!header) return undefined;
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return undefined;
  return token;
}

export function createRequireAuth(service: AuthService = authService) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      next(
        new AppError(
          401,
          "UNAUTHORIZED",
          "Missing or invalid authorization header.",
        ),
      );
      return;
    }

    try {
      const user = await service.verifyAccessToken(token);
      req.user = user;
      req.accessToken = token;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const requireAuth = createRequireAuth(authService);
