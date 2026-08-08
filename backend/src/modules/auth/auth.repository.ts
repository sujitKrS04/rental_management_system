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
}
