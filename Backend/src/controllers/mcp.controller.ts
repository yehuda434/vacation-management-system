import { Request, Response, NextFunction } from 'express';
import { askVacationMcp } from '../mcp/vacationMcpClient.js';
import { AppError } from '../utils/AppError.js';

export async function askMcpQuestion(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const question = String(req.body?.question ?? '').trim();

    if (!question) {
      throw new AppError(400, 'Please enter a question about our vacations.');
    }

    if (question.length > 500) {
      throw new AppError(400, 'Question must not exceed 500 characters.');
    }

    const result = await askVacationMcp(question);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
