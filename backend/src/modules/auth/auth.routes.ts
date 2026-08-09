import { Router } from 'express';
import { AuthController } from './auth.controller';
import { authenticate } from '../../middleware/authenticate';

const controller = new AuthController();
export const authRouter = Router();

// Public routes
authRouter.post('/register', (req, res, next) => controller.register(req, res, next));
authRouter.post('/login',    (req, res, next) => controller.login(req, res, next));
authRouter.post('/refresh',  (req, res, next) => controller.refresh(req, res, next));

// Authenticated routes
authRouter.post('/logout',             (req, res, next) => controller.logout(req, res, next)); // no authenticate — only reads the refresh cookie
authRouter.get('/me',      authenticate, (req, res, next) => controller.me(req, res, next));
