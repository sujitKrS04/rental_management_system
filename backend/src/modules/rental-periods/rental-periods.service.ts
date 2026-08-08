import { LateFeeUnit } from '@prisma/client';
import { RentalPeriodsRepository } from './rental-periods.repository';
import { createError } from '../../middleware/errorHandler';

const repo = new RentalPeriodsRepository();

const VALID_UNITS: LateFeeUnit[] = ['HOURLY', 'DAILY', 'WEEKLY', 'MONTHLY'];

export class RentalPeriodsService {
  findAll() { return repo.findAll(); }

  create(data: { name: string; unit: string; duration: number | string }) {
    if (!data.name?.trim()) throw createError('Name is required', 422, 'VALIDATION_ERROR');
    if (!VALID_UNITS.includes(data.unit as LateFeeUnit))
      throw createError(`Unit must be one of: ${VALID_UNITS.join(', ')}`, 422, 'VALIDATION_ERROR');
    const duration = Number(data.duration);
    if (!duration || duration < 1) throw createError('Duration must be ≥ 1', 422, 'VALIDATION_ERROR');
    return repo.create({ name: data.name.trim(), unit: data.unit as LateFeeUnit, duration });
  }

  update(id: string, data: { name?: string; unit?: string; duration?: number | string }) {
    const unit = data.unit as LateFeeUnit | undefined;
    if (unit && !VALID_UNITS.includes(unit))
      throw createError(`Unit must be one of: ${VALID_UNITS.join(', ')}`, 422, 'VALIDATION_ERROR');
    const duration = data.duration != null ? Number(data.duration) : undefined;
    return repo.update(id, { name: data.name?.trim(), unit, duration });
  }

  delete(id: string) { return repo.delete(id); }
}
