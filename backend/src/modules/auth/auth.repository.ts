import { prisma } from '../../lib/prisma';
import { UserRole } from '@prisma/client';

export class AuthRepository {
  async findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        passwordHash: true,
        role: true,
        profileImage: true,
      },
    });
  }

  async findUserById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        profileImage: true,
        createdAt: true,
      },
    });
  }

  async createUser(data: {
    firstName: string;
    lastName: string;
    email: string;
    passwordHash: string;
    role?: UserRole;
  }) {
    return prisma.user.create({
      data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      },
    });
  }

  async createSession(data: {
    userId: string;
    token: string;
    expiresAt: Date;
  }) {
    return prisma.session.create({ data });
  }

  async findSessionByToken(token: string) {
    return prisma.session.findUnique({
      where: { token },
      include: { user: { select: { id: true, email: true, role: true, firstName: true, lastName: true } } },
    });
  }

  async deleteSession(token: string) {
    return prisma.session.deleteMany({ where: { token } });
  }

  async deleteAllUserSessions(userId: string) {
    return prisma.session.deleteMany({ where: { userId } });
  }

  async cleanExpiredSessions() {
    return prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  }

  // ── Password Reset ─────────────────────────────────────────────────────────

  async createPasswordResetToken(userId: string, tokenHash: string, expiresAt: Date) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (prisma as any).passwordResetToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  }

  async findValidResetToken(tokenHash: string) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (prisma as any).passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, email: true } } },
    });
  }

  async markResetTokenUsed(id: string) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (prisma as any).passwordResetToken.update({
      where: { id },
      data: { usedAt: new Date() },
    });
  }

  async findActiveResetTokensForUser(userId: string) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (prisma as any).passwordResetToken.findMany({
      where: {
        userId,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
  }

  async updateUserPassword(userId: string, passwordHash: string) {
    return prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  }
}
