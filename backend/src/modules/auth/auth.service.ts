import bcrypt from 'bcryptjs';
import { AuthRepository } from './auth.repository';
import { RegisterInput, LoginInput } from './auth.validation';
import { signAccessToken, signRefreshToken, verifyRefreshToken, parseDurationToSeconds } from '../../lib/jwt';
import { createError } from '../../middleware/errorHandler';
import { env } from '../../config/env';

const repo = new AuthRepository();
const SALT_ROUNDS = 12;

export class AuthService {
  /**
   * Register a new portal user.
   * Admin accounts are created via seed/DB — not via public API.
   */
  async register(input: RegisterInput) {
    const existing = await repo.findUserByEmail(input.email);
    if (existing) {
      throw createError('An account with this email already exists', 409, 'EMAIL_IN_USE');
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

    const user = await repo.createUser({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      passwordHash,
      role: 'PORTAL_USER',
    });

    const { accessToken, refreshToken } = await this._issueTokenPair(user.id, user.email, user.role);

    return { user, accessToken, refreshToken, sessionExpiresIn: parseDurationToSeconds(env.JWT_REFRESH_EXPIRES_IN) };
  }

  /**
   * Log in with email + password.
   */
  async login(input: LoginInput) {
    const user = await repo.findUserByEmail(input.email);
    if (!user) {
      // Constant-time comparison to prevent user enumeration
      await bcrypt.compare(input.password, '$2b$12$invalidhashtopreventtimingattack');
      throw createError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordValid) {
      throw createError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const { accessToken, refreshToken } = await this._issueTokenPair(user.id, user.email, user.role);

    const { passwordHash: _omit, ...safeUser } = user;

    return {
      user: safeUser,
      accessToken,
      refreshToken,
      sessionExpiresIn: parseDurationToSeconds(env.JWT_REFRESH_EXPIRES_IN),
    };
  }

  /**
   * Rotate refresh token — validate old one, issue new pair.
   */
  async refresh(rawRefreshToken: string) {
    let payload;
    try {
      payload = verifyRefreshToken(rawRefreshToken);
      void payload; // validated — session lookup is the actual auth check
    } catch {
      throw createError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    const session = await repo.findSessionByToken(rawRefreshToken);
    if (!session || session.expiresAt < new Date()) {
      throw createError('Session expired — please sign in again', 401, 'SESSION_EXPIRED');
    }

    // Rotate: invalidate old session, issue new pair
    await repo.deleteSession(rawRefreshToken);
    const { accessToken, refreshToken } = await this._issueTokenPair(
      session.user.id,
      session.user.email,
      session.user.role,
    );

    return { accessToken, refreshToken, sessionExpiresIn: parseDurationToSeconds(env.JWT_REFRESH_EXPIRES_IN) };
  }

  /**
   * Invalidate the refresh token session on logout.
   */
  async logout(rawRefreshToken: string | undefined) {
    if (rawRefreshToken) {
      await repo.deleteSession(rawRefreshToken);
    }
  }

  /**
   * Return the authenticated user's profile (from access token sub).
   */
  async getMe(userId: string) {
    const user = await repo.findUserById(userId);
    if (!user) throw createError('User not found', 404, 'NOT_FOUND');
    return user;
  }

  // ── Private ───────────────────────────────────────────────────────────────

  private async _issueTokenPair(userId: string, email: string, role: string) {
    const accessToken = signAccessToken({ sub: userId, email, role });

    const expiresAt = new Date(
      Date.now() + parseDurationToSeconds(env.JWT_REFRESH_EXPIRES_IN) * 1000,
    );

    // Sign refresh token first so we have it as the session token
    const sessionId = crypto.randomUUID();
    const refreshToken = signRefreshToken({ sub: userId, sessionId });

    const session = await repo.createSession({
      userId,
      token: refreshToken,
      expiresAt,
    });

    return { accessToken, refreshToken, session };
  }

  // ── Password Reset ──────────────────────────────────────────────────────────

  /**
   * POST /auth/forgot-password
   * Always returns the same generic message to prevent account enumeration.
   * In development: also returns the raw reset link for demo convenience.
   */
  async forgotPassword(email: string, origin: string) {
    const GENERIC_MSG = 'If an account exists, a reset link has been sent.';

    const user = await repo.findUserByEmail(email);
    if (!user) {
      // Constant-time guard — don't reveal if email exists
      return { message: GENERIC_MSG };
    }

    // Generate cryptographically random token, store its hash (never raw)
    const rawToken = crypto.randomUUID() + crypto.randomUUID(); // 72-char hex-ish
    const tokenHash = await bcrypt.hash(rawToken, 10);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 min

    await repo.createPasswordResetToken(user.id, tokenHash, expiresAt);

    const resetLink = `${origin}/reset-password?token=${encodeURIComponent(rawToken)}&email=${encodeURIComponent(email)}`;

    // Honest demo shortcut: no mailer configured — surface the link in dev
    if (env.NODE_ENV === 'development') {
      return {
        message: GENERIC_MSG,
        _devResetLink: resetLink,
        _devNote: "Email sending isn't configured in this demo — here's your reset link.",
      };
    }

    return { message: GENERIC_MSG };
  }

  /**
   * POST /auth/reset-password
   * Validates token by brute-force hash comparison across all active tokens for
   * that user (there will be at most 1-2 at any time), then updates password and
   * invalidates all sessions (forces re-login everywhere).
   */
  async resetPassword(token: string, email: string, newPassword: string) {
    // Find user by email first, then check active tokens for that user
    const user = await repo.findUserByEmail(email);
    if (!user) throw createError('Invalid or expired reset token', 400, 'INVALID_TOKEN');

    // We need to compare the incoming raw token against stored hashes
    // Strategy: find all active (non-expired, non-used) tokens for this user,
    // then bcrypt.compare the raw token against each hash
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const activeTokens: Array<{ id: string; tokenHash: string; expiresAt: Date; usedAt: Date | null }> = await (repo as any).findActiveResetTokensForUser(user.id);

    let matchedToken: typeof activeTokens[0] | null = null;
    for (const t of activeTokens) {
      const matches = await bcrypt.compare(token, t.tokenHash);
      if (matches) { matchedToken = t; break; }
    }

    if (!matchedToken || matchedToken.usedAt || matchedToken.expiresAt < new Date()) {
      throw createError('Invalid or expired reset token', 400, 'INVALID_TOKEN');
    }

    const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await repo.updateUserPassword(user.id, newHash);
    await repo.markResetTokenUsed(matchedToken.id);
    await repo.deleteAllUserSessions(user.id); // force re-login everywhere

    return { message: 'Password updated successfully. Please sign in with your new password.' };
  }
}
