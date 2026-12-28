import { Router } from 'express';
import { exportLikesCsv, getLikesReport } from '../controllers/reports.controller.js';
import { verifyAdmin, verifyLoggedIn } from '../middlewares/auth.middleware.js';

export const reportsRouter = Router();

reportsRouter.get('/likes', verifyLoggedIn, verifyAdmin, getLikesReport);
reportsRouter.get('/csv', verifyLoggedIn, verifyAdmin, exportLikesCsv);
