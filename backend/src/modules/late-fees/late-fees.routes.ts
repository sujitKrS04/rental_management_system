import { Router } from 'express';
import { LateFeesController } from './late-fees.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';

const controller = new LateFeesController();
export const lateFeesRouter = Router();

lateFeesRouter.use(authenticate, adminOnly);

lateFeesRouter.get('/',        (req, res, next) => controller.getAll(req, res, next));
lateFeesRouter.post('/',       (req, res, next) => controller.create(req, res, next));
lateFeesRouter.patch('/:id',   (req, res, next) => controller.update(req, res, next));
lateFeesRouter.delete('/:id',  (req, res, next) => controller.delete(req, res, next));
