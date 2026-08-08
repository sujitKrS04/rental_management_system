import { LeasesRepository } from './leases.repository';
import { RentalOrderStatus } from '@prisma/client';
import { createError } from '../../middleware/errorHandler';

const repo = new LeasesRepository();

export class LeasesService {
  async findAll() { return repo.findAll(); }

  async findById(id: string) {
    const order = await repo.findById(id);
    if (!order) throw createError(`Order "${id}" not found`, 404, 'NOT_FOUND');
    return order;
  }

  async cancel(id: string) {
    const order = await this.findById(id);
    if (order.status === RentalOrderStatus.CANCELLED) {
      throw createError('Order is already cancelled', 400, 'ALREADY_CANCELLED');
    }
    return repo.updateStatus(id, RentalOrderStatus.CANCELLED);
  }

  async findByCustomer(customerId: string) {
    return repo.findByCustomer(customerId);
  }
}
