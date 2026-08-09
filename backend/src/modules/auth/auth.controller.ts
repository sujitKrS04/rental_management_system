import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { registerSchema, loginSchema } from './auth.validation';
import { ZodError } from 'zod';
import { createError } from '../../middleware/errorHandler';

const service = new AuthService();

const REFRESH_COOKIE = 'rms_refresh';
const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env['NODE_ENV'] === 'production',
  sameSite: 'lax' as const,
  maxAge: maxAge * 1000,
  path: '/',
});

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = registerSchema.parse(req.body);
      const { user, accessToken, refreshToken, sessionExpiresIn } = await service.register(input);

      res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions(sessionExpiresIn));
      res.status(201).json({
        success: true,
        data: { user, accessToken },
      });
    } catch (err) {
      if (err instanceof ZodError) {
        return next(createError(err.errors[0]?.message ?? 'Validation error', 422, 'VALIDATION_ERROR'));
      }
      next(err);
    }
  }

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = loginSchema.parse(req.body);
      const { user, accessToken, refreshToken, sessionExpiresIn } = await service.login(input);

      res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions(sessionExpiresIn));
      res.json({
        success: true,
        data: { user, accessToken },
      });
    } catch (err) {
      if (err instanceof ZodError) {
        return next(createError(err.errors[0]?.message ?? 'Validation error', 422, 'VALIDATION_ERROR'));
      }
      next(err);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;
      if (!rawToken) {
        return next(createError('No refresh token provided', 401, 'NO_REFRESH_TOKEN'));
      }
      const { accessToken, refreshToken, sessionExpiresIn } = await service.refresh(rawToken);

      // Rotate cookie
      res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions(sessionExpiresIn));
      res.json({ success: true, data: { accessToken } });
    } catch (err) {
      next(err);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;
      await service.logout(rawToken);
      res.clearCookie(REFRESH_COOKIE, { path: '/' });
      res.json({ success: true, data: null });
    } catch (err) {
      next(err);
    }
  }

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await service.getMe(req.user!.id);
      res.json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  }

  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = req.body;
      if (!email || typeof email !== 'string') {
        return next(createError('Email is required', 422, 'VALIDATION_ERROR'));
      }
      // Derive the frontend origin so the reset link points at the right domain
      const origin = req.headers.origin || process.env['CORS_ORIGIN'] || 'http://localhost:3000';
      const result = await service.forgotPassword(email.toLowerCase().trim(), origin);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token, email, newPassword } = req.body;
      if (!token || !email || !newPassword) {
        return next(createError('token, email, and newPassword are required', 422, 'VALIDATION_ERROR'));
      }
      if (newPassword.length < 8) {
        return next(createError('Password must be at least 8 characters', 422, 'VALIDATION_ERROR'));
      }
      const result = await service.resetPassword(token, email, newPassword);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}
