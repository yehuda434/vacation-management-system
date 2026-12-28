import { Request, Response, NextFunction } from 'express';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

export async function likeVacation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const vacationId = Number(req.params.id);

    if (!Number.isInteger(vacationId) || vacationId <= 0) {
      throw new AppError(400, 'Invalid vacation ID.');
    }

    const [vacations] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM vacations WHERE id = ? LIMIT 1',
      [vacationId]
    );

    if (vacations.length === 0) {
      throw new AppError(404, 'Vacation not found.');
    }

    await pool.query(
      'INSERT IGNORE INTO likes (user_id, vacation_id) VALUES (?, ?)',
      [userId, vacationId]
    );

    const [countRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM likes WHERE vacation_id = ?',
      [vacationId]
    );

    res.status(200).json({
      vacationId,
      likesCount: Number(countRows[0]?.cnt ?? 0),
      isLiked: true,
    });
  } catch (err) {
    next(err);
  }
}

export async function unlikeVacation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const vacationId = Number(req.params.id);

    if (!Number.isInteger(vacationId) || vacationId <= 0) {
      throw new AppError(400, 'Invalid vacation ID.');
    }

    const [vacations] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM vacations WHERE id = ? LIMIT 1',
      [vacationId]
    );

    if (vacations.length === 0) {
      throw new AppError(404, 'Vacation not found.');
    }

    await pool.query(
      'DELETE FROM likes WHERE user_id = ? AND vacation_id = ?',
      [userId, vacationId]
    );

    const [countRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM likes WHERE vacation_id = ?',
      [vacationId]
    );

    res.status(200).json({
      vacationId,
      likesCount: Number(countRows[0]?.cnt ?? 0),
      isLiked: false,
    });
  } catch (err) {
    next(err);
  }
}
