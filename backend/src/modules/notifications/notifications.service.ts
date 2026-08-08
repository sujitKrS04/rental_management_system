import { prisma } from '../../lib/prisma';
import { NotificationsRepository } from './notifications.repository';

const repo = new NotificationsRepository();

/**
 * Internal helper — call from other services to create a notification.
 * NOT exposed as an HTTP endpoint; used inside pickup/return/settle flows.
 *
 * Safe to call inside a Prisma $transaction by passing the `tx` client:
 *   await createNotification(userId, message, tx)
 */
export async function createNotification(
  userId: string,
  message: string,
  tx?: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
): Promise<void> {
  const client = tx ?? prisma;
  await client.notification.create({
    data: { userId, message },
  });
}

export async function getNotifications(userId: string) {
  const [notifications, unread] = await Promise.all([
    repo.findByUser(userId),
    repo.unreadCount(userId),
  ]);
  return { notifications, unread };
}

export async function markOneRead(id: string, userId: string) {
  await repo.markOneRead(id, userId);
}

export async function markAllRead(userId: string) {
  await repo.markAllRead(userId);
}
