import { Request, Response, NextFunction } from 'express';
import { generateDestinationRecommendation } from '../services/ai.service.js';
import { AppError } from '../utils/AppError.js';

export async function getAiRecommendation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const destination = String(req.body?.destination ?? '').trim();

    if (!destination) {
      throw new AppError(400, 'Please enter a travel destination.');
    }

    if (destination.length > 100) {
      throw new AppError(400, 'Destination name must not exceed 100 characters.');
    }

    const recommendation = await generateDestinationRecommendation(destination);
    res.status(200).json(recommendation);
  } catch (err) {
    next(err);
  }
}
