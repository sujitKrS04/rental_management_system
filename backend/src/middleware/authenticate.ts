import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../lib/jwt';
import { createError } from './errorHandler';

/**
 * JWT Authentication Middleware.
 * Validates Bearer token from Authorization header.
 * Attaches decoded user payload to req.user.
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      return next(createError('Missing or malformed Authorization header', 401, 'UNAUTHORIZED'));
    }

    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);

    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };

    next();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Invalid token';
    if (message.includes('expired')) {
      return next(createError('Access token expired', 401, 'TOKEN_EXPIRED'));
    }
    next(createError('Invalid token', 401, 'INVALID_TOKEN'));
  }
}
