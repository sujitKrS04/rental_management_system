import { PaymentsRepository } from './payments.repository';
import { PaymentStatus } from '@prisma/client';

const repo = new PaymentsRepository();

export class PaymentsService {
  async findAll() { return repo.findAll(); }
  async findByOrder(orderId: string) { return repo.findByOrder(orderId); }
  async markPaid(id: string) { return repo.updateStatus(id, PaymentStatus.PAID); }
  async markFailed(id: string) { return repo.updateStatus(id, PaymentStatus.FAILED); }
}
