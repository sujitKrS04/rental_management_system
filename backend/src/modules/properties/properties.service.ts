import { PropertiesRepository } from './properties.repository';
import { createError } from '../../middleware/errorHandler';

const repo = new PropertiesRepository();

export class PropertiesService {
  async findAll() { return repo.findAll(); }

  async findById(id: string) {
    const product = await repo.findById(id);
    if (!product) throw createError(`Product "${id}" not found`, 404, 'NOT_FOUND');
    return product;
  }

  async create(data: { name: string; description?: string }) {
    return repo.create(data);
  }

  async update(id: string, data: { name?: string; description?: string }) {
    await this.findById(id);
    return repo.update(id, data);
  }

  async delete(id: string) {
    await this.findById(id);
    return repo.delete(id);
  }
}
