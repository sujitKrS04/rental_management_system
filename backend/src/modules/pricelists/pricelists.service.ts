import { PricelistsRepository } from './pricelists.repository';
import { createError } from '../../middleware/errorHandler';

const repo = new PricelistsRepository();

export class PricelistsService {
  findAll() { return repo.findAll(); }

  async findById(id: string) {
    const pl = await repo.findById(id);
    if (!pl) throw createError(`Pricelist "${id}" not found`, 404, 'NOT_FOUND');
    return pl;
  }

  create(data: {
    name: string;
    isDefault?: boolean;
    validFrom?: string | null;
    validTo?: string | null;
  }) {
    if (!data.name?.trim()) throw createError('Pricelist name is required', 422, 'VALIDATION_ERROR');
    return repo.create({
      name: data.name.trim(),
      isDefault: data.isDefault ?? false,
      validFrom: data.validFrom ? new Date(data.validFrom) : null,
      validTo: data.validTo ? new Date(data.validTo) : null,
    });
  }

  async update(
    id: string,
    data: {
      name?: string;
      isDefault?: boolean;
      validFrom?: string | null;
      validTo?: string | null;
    },
  ) {
    await this.findById(id);
    return repo.update(id, {
      name: data.name?.trim(),
      isDefault: data.isDefault,
      validFrom: data.validFrom ? new Date(data.validFrom) : data.validFrom === null ? null : undefined,
      validTo: data.validTo ? new Date(data.validTo) : data.validTo === null ? null : undefined,
    });
  }

  async delete(id: string) {
    const pl = await this.findById(id);
    if (pl.isDefault) throw createError('Cannot delete the default pricelist', 409, 'DELETE_DEFAULT');
    return repo.delete(id);
  }

  // ── Items ─────────────────────────────────────────────────────────────────

  async createItem(
    priceListId: string,
    data: {
      productId: string;
      variantId?: string | null;
      rentalPeriodId: string;
      pricePerUnit: number;
    },
  ) {
    await this.findById(priceListId);
    if (!data.productId) throw createError('productId is required', 422, 'VALIDATION_ERROR');
    if (!data.rentalPeriodId) throw createError('rentalPeriodId is required', 422, 'VALIDATION_ERROR');
    if (data.pricePerUnit == null || data.pricePerUnit < 0) {
      throw createError('pricePerUnit must be ≥ 0', 422, 'VALIDATION_ERROR');
    }
    return repo.createItem({ priceListId, ...data });
  }

  deleteItem(itemId: string) {
    return repo.deleteItem(itemId);
  }
}
