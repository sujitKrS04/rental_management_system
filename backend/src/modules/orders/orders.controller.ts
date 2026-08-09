import { Request, Response, NextFunction } from 'express';
import { OrdersService, CreateOrderSchema } from './orders.service';
import { OrdersRepository } from './orders.repository';

const service = new OrdersService(new OrdersRepository());

export async function createOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const input = CreateOrderSchema.parse(req.body);
    const result = await service.createOrder(input, req.user!.id);
    res.status(201).json({ data: result });
  } catch (err) {
    next(err);
  }
}

export async function getMyOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const orders = await service.getMyOrders(req.user!.id);
    res.json({ data: orders });
  } catch (err) {
    next(err);
  }
}

export async function getMyOrderById(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await service.getMyOrderById(req.params.id, req.user!.id);
    res.json({ data: order });
  } catch (err) {
    next(err);
  }
}

export async function getAllOrders(_req: Request, res: Response, next: NextFunction) {
  try {
    const orders = await service.getAllOrders();
    res.json({ data: orders });
  } catch (err) {
    next(err);
  }
}
