import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { createError } from './errorHandler';

/**
 * Role Guard Middleware.
 * Must be composed AFTER the `authenticate` middleware — req.user must exist.
 *
 * Supports exactly two roles per the PDF spec:
 *   - ADMIN
 *   - PORTAL_USER
 *
 * Usage:
 *   router.get('/admin-only', authenticate, requireRole('ADMIN'), handler)
 *   router.get('/portal-only', authenticate, requireRole('PORTAL_USER'), handler)
 *   router.get('/any-auth',    authenticate, requireRole('ADMIN', 'PORTAL_USER'), handler)
 */
export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(createError('Not authenticated', 401, 'UNAUTHORIZED'));
    }

    const userRole = req.user.role as UserRole;

    if (!roles.includes(userRole)) {
      return next(
        createError(
          `Access denied — requires ${roles.join(' or ')} role`,
          403,
          'FORBIDDEN',
        ),
      );
    }

    next();
  };
}

/**
 * Convenience guards — import these directly instead of requireRole('ADMIN').
 */
export const adminOnly = requireRole(UserRole.ADMIN);
export const portalOnly = requireRole(UserRole.PORTAL_USER);
export const anyRole = requireRole(UserRole.ADMIN, UserRole.PORTAL_USER);
