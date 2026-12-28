import { Router } from 'express';
import { getAiRecommendation } from '../controllers/ai.controller.js';
import { verifyLoggedIn } from '../middlewares/auth.middleware.js';

export const aiRouter = Router();

aiRouter.post('/recommend', verifyLoggedIn, getAiRecommendation);
