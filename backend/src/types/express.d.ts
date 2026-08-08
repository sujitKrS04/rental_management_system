import { Request } from 'express';

/**
 * Augment Express Request to include authenticated user payload.
 * Populated by the `authenticate` middleware.
 */
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: string;
      };
    }
  }
}

export {};
