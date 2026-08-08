import { ProductsRepository } from './products.repository';
import { createError } from '../../middleware/errorHandler';

const repo = new ProductsRepository();

export class ProductsService {
  // ── Products ──────────────────────────────────────────────────────────────

  findAll() {
    return repo.findAll();
  }

  async findById(id: string) {
    const product = await repo.findById(id);
    if (!product) throw createError(`Product "${id}" not found`, 404, 'NOT_FOUND');
    return product;
  }

  create(data: { name: string; description?: string }) {
    if (!data.name?.trim()) throw createError('Product name is required', 422, 'VALIDATION_ERROR');
    return repo.create({ name: data.name.trim(), description: data.description?.trim() });
  }

  async update(id: string, data: { name?: string; description?: string }) {
    await this.findById(id);
    return repo.update(id, {
      name: data.name?.trim(),
      description: data.description?.trim(),
    });
  }

  async delete(id: string) {
    await this.findById(id);
    return repo.delete(id);
  }

  // ── Variants ──────────────────────────────────────────────────────────────

  async createVariant(
    productId: string,
    data: {
      sku: string;
      barcode?: string;
      stockQuantity?: number;
      attributeValueIds?: string[];
    },
  ) {
    await this.findById(productId);
    if (!data.sku?.trim()) throw createError('SKU is required', 422, 'VALIDATION_ERROR');
    return repo.createVariant({
      productId,
      sku: data.sku.trim(),
      barcode: data.barcode?.trim() || undefined,
      stockQuantity: data.stockQuantity ?? 0,
      attributeValueIds: data.attributeValueIds,
    });
  }

  updateVariant(
    variantId: string,
    data: { sku?: string; barcode?: string; stockQuantity?: number },
  ) {
    return repo.updateVariant(variantId, {
      sku: data.sku?.trim(),
      barcode: data.barcode?.trim() || undefined,
      stockQuantity: data.stockQuantity,
    });
  }

  deleteVariant(variantId: string) {
    return repo.deleteVariant(variantId);
  }

  // ── Attributes ────────────────────────────────────────────────────────────

  findAllAttributes() {
    return repo.findAllAttributes();
  }

  createAttributeValue(attributeId: string, value: string) {
    if (!value?.trim()) throw createError('Attribute value is required', 422, 'VALIDATION_ERROR');
    return repo.createAttributeValue(attributeId, value.trim());
  }
}
