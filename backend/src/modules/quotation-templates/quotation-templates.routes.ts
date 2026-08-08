import { Router } from 'express';
import { QuotationTemplatesController } from './quotation-templates.controller';
import { authenticate } from '../../middleware/authenticate';
import { adminOnly } from '../../middleware/role.middleware';

const controller = new QuotationTemplatesController();
export const quotationTemplatesRouter = Router();

quotationTemplatesRouter.use(authenticate, adminOnly);

quotationTemplatesRouter.get('/',        (req, res, next) => controller.getAll(req, res, next));
quotationTemplatesRouter.post('/',       (req, res, next) => controller.create(req, res, next));
quotationTemplatesRouter.get('/:id',     (req, res, next) => controller.getById(req, res, next));
quotationTemplatesRouter.patch('/:id',   (req, res, next) => controller.update(req, res, next));
quotationTemplatesRouter.delete('/:id',  (req, res, next) => controller.delete(req, res, next));
