import { QuotationTemplatesRepository } from './quotation-templates.repository';
import { createError } from '../../middleware/errorHandler';

const repo = new QuotationTemplatesRepository();

export class QuotationTemplatesService {
  findAll() { return repo.findAll(); }

  async findById(id: string) {
    const tpl = await repo.findById(id);
    if (!tpl) throw createError(`Template "${id}" not found`, 404, 'NOT_FOUND');
    return tpl;
  }

  create(data: { name: string; headerContent: string; footerContent: string }) {
    if (!data.name?.trim()) throw createError('Template name is required', 422, 'VALIDATION_ERROR');
    if (!data.headerContent?.trim()) throw createError('Header content is required', 422, 'VALIDATION_ERROR');
    if (!data.footerContent?.trim()) throw createError('Footer content is required', 422, 'VALIDATION_ERROR');
    return repo.create({
      name: data.name.trim(),
      headerContent: data.headerContent.trim(),
      footerContent: data.footerContent.trim(),
    });
  }

  async update(id: string, data: { name?: string; headerContent?: string; footerContent?: string }) {
    await this.findById(id);
    return repo.update(id, {
      name: data.name?.trim(),
      headerContent: data.headerContent?.trim(),
      footerContent: data.footerContent?.trim(),
    });
  }

  async delete(id: string) {
    await this.findById(id);
    return repo.delete(id);
  }
}
