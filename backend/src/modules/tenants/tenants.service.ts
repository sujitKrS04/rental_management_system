import { TenantsRepository } from './tenants.repository';
import { createError } from '../../middleware/errorHandler';

const repo = new TenantsRepository();

export class TenantsService {
  async findAll() { return repo.findAll(); }

  async findById(id: string) {
    const user = await repo.findById(id);
    if (!user) throw createError(`Tenant "${id}" not found`, 404, 'NOT_FOUND');
    return user;
  }

  async update(id: string, data: { firstName?: string; lastName?: string }) {
    await this.findById(id);
    return repo.update(id, data);
  }

  async delete(id: string) {
    await this.findById(id);
    return repo.delete(id);
  }

  async findOrders(tenantId: string) {
    await this.findById(tenantId);
    return repo.findOrdersByTenant(tenantId);
  }
}
