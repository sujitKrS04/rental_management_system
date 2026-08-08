import { Request, Response, NextFunction } from 'express';
import { QuotationsService, CreateQuotationSchema, AddLineSchema, ConfirmQuotationSchema } from './quotations.service';
import { QuotationsRepository } from './quotations.repository';
import { OrdersService } from '../orders/orders.service';
import { OrdersRepository } from '../orders/orders.repository';

// Wire dependencies: QuotationsService ← OrdersService ← OrdersRepository
const ordersRepo = new OrdersRepository();
const ordersService = new OrdersService(ordersRepo);
const quotationsRepo = new QuotationsRepository();
const service = new QuotationsService(quotationsRepo, ordersService);

export async function listQuotations(_req: Request, res: Response, next: NextFunction) {
  try {
    const quotations = await service.getQuotations();
    res.json({ data: quotations });
  } catch (e) { next(e); }
}

export async function getQuotation(req: Request, res: Response, next: NextFunction) {
  try {
    const quotation = await service.getQuotationById(req.params.id);
    res.json({ data: quotation });
  } catch (e) { next(e); }
}

export async function createQuotation(req: Request, res: Response, next: NextFunction) {
  try {
    const body = CreateQuotationSchema.parse(req.body);
    const adminId = (req as Request & { user?: { id: string } }).user?.id ?? '';
    const quotation = await service.createQuotation(body, adminId);
    res.status(201).json({ data: quotation });
  } catch (e) { next(e); }
}

export async function addLine(req: Request, res: Response, next: NextFunction) {
  try {
    const body = AddLineSchema.parse(req.body);
    const line = await service.addLine(req.params.id, body);
    res.status(201).json({ data: line });
  } catch (e) { next(e); }
}

export async function removeLine(req: Request, res: Response, next: NextFunction) {
  try {
    await service.removeLine(req.params.id, req.params.lineId);
    res.status(204).end();
  } catch (e) { next(e); }
}

export async function sendQuotation(req: Request, res: Response, next: NextFunction) {
  try {
    const quotation = await service.sendQuotation(req.params.id);
    res.json({ data: quotation });
  } catch (e) { next(e); }
}

export async function cancelQuotation(req: Request, res: Response, next: NextFunction) {
  try {
    const quotation = await service.cancelQuotation(req.params.id);
    res.json({ data: quotation });
  } catch (e) { next(e); }
}

export async function confirmQuotation(req: Request, res: Response, next: NextFunction) {
  try {
    const body = ConfirmQuotationSchema.parse(req.body);
    const result = await service.confirmQuotation(req.params.id, body);
    res.status(201).json({ data: result });
  } catch (e) { next(e); }
}

export async function listCustomers(_req: Request, res: Response, next: NextFunction) {
  try {
    const users = await service.getPortalUsers();
    res.json({ data: users });
  } catch (e) { next(e); }
}

export async function listTemplates(_req: Request, res: Response, next: NextFunction) {
  try {
    const templates = await service.getTemplates();
    res.json({ data: templates });
  } catch (e) { next(e); }
}

export async function listVariants(_req: Request, res: Response, next: NextFunction) {
  try {
    const variants = await service.getVariants();
    res.json({ data: variants });
  } catch (e) { next(e); }
}

export async function listRentalPeriods(_req: Request, res: Response, next: NextFunction) {
  try {
    const periods = await service.getRentalPeriods();
    res.json({ data: periods });
  } catch (e) { next(e); }
}
