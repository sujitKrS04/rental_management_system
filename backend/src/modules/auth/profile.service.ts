import { prisma } from '../../lib/prisma';
import bcrypt from 'bcryptjs';

// ── Profile ───────────────────────────────────────────────────────────────────

export interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  profileImage?: string | null;
}

export async function getProfile(userId: string) {
  return prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true, firstName: true, lastName: true, email: true,
      profileImage: true, role: true, createdAt: true,
    },
  });
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.firstName  && { firstName:    input.firstName }),
      ...(input.lastName   && { lastName:     input.lastName }),
      ...(input.profileImage !== undefined && { profileImage: input.profileImage }),
    },
    select: {
      id: true, firstName: true, lastName: true, email: true,
      profileImage: true, role: true, createdAt: true,
    },
  });
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new Error('Current password is incorrect');
  const hash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: hash } });
}

// ── Addresses ─────────────────────────────────────────────────────────────────

export interface AddressInput {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault?: boolean;
}

export async function getAddresses(userId: string) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
  });
}

export async function createAddress(userId: string, input: AddressInput) {
  // If new address is marked default, clear existing defaults first
  if (input.isDefault) {
    await prisma.address.updateMany({
      where: { userId },
      data: { isDefault: false },
    });
  }
  return prisma.address.create({
    data: { userId, ...input, isDefault: input.isDefault ?? false },
  });
}

export async function updateAddress(
  userId: string,
  addressId: string,
  input: Partial<AddressInput>,
) {
  // Verify ownership
  await prisma.address.findFirstOrThrow({ where: { id: addressId, userId } });

  if (input.isDefault) {
    await prisma.address.updateMany({
      where: { userId, NOT: { id: addressId } },
      data: { isDefault: false },
    });
  }
  return prisma.address.update({ where: { id: addressId }, data: input });
}

export async function deleteAddress(userId: string, addressId: string) {
  await prisma.address.findFirstOrThrow({ where: { id: addressId, userId } });
  await prisma.address.delete({ where: { id: addressId } });
}

export async function setDefaultAddress(userId: string, addressId: string) {
  await prisma.address.findFirstOrThrow({ where: { id: addressId, userId } });
  await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
  return prisma.address.update({ where: { id: addressId }, data: { isDefault: true } });
}

// ── Payment Info (read-only for portal user) ──────────────────────────────────

export async function getMyPayments(userId: string) {
  return prisma.payment.findMany({
    where: { userId },
    include: {
      order: { select: { id: true, orderNo: true, status: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}
