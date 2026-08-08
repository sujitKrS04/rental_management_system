import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
}

export function errorHandler(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const statusCode = err.statusCode ?? 500;
  const message = err.message ?? 'Internal Server Error';

  // Don't leak stack traces in production
  const body =
    process.env.NODE_ENV === 'production'
      ? { error: { code: err.code ?? 'INTERNAL_ERROR', message } }
      : {
          error: {
            code: err.code ?? 'INTERNAL_ERROR',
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
