import { Router } from 'express';
import { RentalPeriodsController } from './rental-periods.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';

const controller = new RentalPeriodsController();
export const rentalPeriodsRouter = Router();

rentalPeriodsRouter.use(authenticate, adminOnly);

rentalPeriodsRouter.get('/',        (req, res, next) => controller.getAll(req, res, next));
rentalPeriodsRouter.post('/',       (req, res, next) => controller.create(req, res, next));
rentalPeriodsRouter.patch('/:id',   (req, res, next) => controller.update(req, res, next));
rentalPeriodsRouter.delete('/:id',  (req, res, next) => controller.delete(req, res, next));
