import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
}

export function errorHandler(
  err: AppError | ZodError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  // ── Zod validation errors → 422 ───────────────────────────────────────────
  if (err instanceof ZodError) {
    res.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        fields: err.errors.map((e) => ({
          path: e.path.join('.'),
          message: e.message,
        })),
      },
    });
    return;
  }

  const statusCode = (err as AppError).statusCode ?? 500;
  const message = err.message ?? 'Internal Server Error';

  // Don't leak stack traces in production
  const body =
    process.env.NODE_ENV === 'production'
      ? { error: { code: (err as AppError).code ?? 'INTERNAL_ERROR', message } }
      : {
          error: {
            code: (err as AppError).code ?? 'INTERNAL_ERROR',
            message,
            stack: err.stack,
          },
        };

  res.status(statusCode).json(body);
}

export function createError(
  message: string,
  statusCode: number,
  code?: string,
): AppError {
  const err = new Error(message) as AppError;
  err.statusCode = statusCode;
  err.code = code;
  return err;
}
