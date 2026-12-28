import { Router } from 'express';
import { getCurrentUser, login, register } from '../controllers/auth.controller.js';
import { verifyLoggedIn } from '../middlewares/auth.middleware.js';

export const authRouter = Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.get('/me', verifyLoggedIn, getCurrentUser);
