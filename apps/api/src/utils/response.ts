import type { Response } from "express";

export interface SuccessResponse<T> {
  success: true;
  message?: string;
  data?: T;
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  payload: { message?: string; data?: T },
): void {
  const body: SuccessResponse<T> = {
    success: true,
    ...(payload.message !== undefined ? { message: payload.message } : {}),
    ...(payload.data !== undefined ? { data: payload.data } : {}),
  };

  res.status(statusCode).json(body);
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: Record<string, string[]>,
): void {
  const body: ErrorResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };

  res.status(statusCode).json(body);
}
