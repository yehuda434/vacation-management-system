import { Router } from 'express';
import { askMcpQuestion } from '../controllers/mcp.controller.js';
import { verifyLoggedIn } from '../middlewares/auth.middleware.js';

export const mcpRouter = Router();

mcpRouter.post('/ask', verifyLoggedIn, askMcpQuestion);
