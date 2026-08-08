import { Router } from 'express';
import { PropertiesController } from './properties.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';

const controller = new PropertiesController();
export const propertiesRouter = Router();

propertiesRouter.use(authenticate);

propertiesRouter.get('/', (req, res, next) => controller.getAll(req, res, next));
propertiesRouter.post('/', adminOnly, (req, res, next) => controller.create(req, res, next));
propertiesRouter.get('/:id', (req, res, next) => controller.getById(req, res, next));
propertiesRouter.patch('/:id', adminOnly, (req, res, next) => controller.update(req, res, next));
propertiesRouter.delete('/:id', adminOnly, (req, res, next) => controller.delete(req, res, next));
