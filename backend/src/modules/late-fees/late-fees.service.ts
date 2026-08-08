import { LateFeeUnit } from '@prisma/client';
import { LateFeesRepository } from './late-fees.repository';
import { createError } from '../../middleware/errorHandler';

const repo = new LateFeesRepository();
const VALID_UNITS: LateFeeUnit[] = ['HOURLY', 'DAILY', 'WEEKLY', 'MONTHLY'];

export class LateFeesService {
  findAll() { return repo.findAll(); }

  create(data: {
    name: string;
    unit: string;
    ratePerUnit: number | string;
    gracePeriod?: number | string;
    maxLateFee?: number | string | null;
  }) {
    if (!data.name?.trim()) throw createError('Name is required', 422, 'VALIDATION_ERROR');
    if (!VALID_UNITS.includes(data.unit as LateFeeUnit))
      throw createError(`Unit must be one of: ${VALID_UNITS.join(', ')}`, 422, 'VALIDATION_ERROR');
    const ratePerUnit = Number(data.ratePerUnit);
    if (isNaN(ratePerUnit) || ratePerUnit < 0)
      throw createError('ratePerUnit must be ≥ 0', 422, 'VALIDATION_ERROR');
    const maxLateFee = data.maxLateFee != null && data.maxLateFee !== ''
      ? Number(data.maxLateFee) : null;
    return repo.create({
      name: data.name.trim(),
      unit: data.unit as LateFeeUnit,
      ratePerUnit,
      gracePeriod: data.gracePeriod != null ? Number(data.gracePeriod) : 0,
      maxLateFee,
    });
  }

  update(
    id: string,
    data: {
      name?: string;
      unit?: string;
      ratePerUnit?: number | string;
      gracePeriod?: number | string;
      maxLateFee?: number | string | null;
    },
  ) {
    const unit = data.unit as LateFeeUnit | undefined;
    if (unit && !VALID_UNITS.includes(unit))
      throw createError(`Unit must be one of: ${VALID_UNITS.join(', ')}`, 422, 'VALIDATION_ERROR');
    const maxLateFee = data.maxLateFee != null && data.maxLateFee !== ''
      ? Number(data.maxLateFee) : data.maxLateFee === null ? null : undefined;
    return repo.update(id, {
      name: data.name?.trim(),
      unit,
      ratePerUnit: data.ratePerUnit != null ? Number(data.ratePerUnit) : undefined,
      gracePeriod: data.gracePeriod != null ? Number(data.gracePeriod) : undefined,
      maxLateFee,
    });
  }

  delete(id: string) { return repo.delete(id); }
}
