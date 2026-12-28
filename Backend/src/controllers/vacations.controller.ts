import { Request, Response, NextFunction } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import path from 'node:path';
import fs from 'node:fs';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { deleteUploadedFile } from '../middlewares/upload.middleware.js';
import {
  PaginatedVacationsResponse,
  VacationDto,
  VacationFilter,
  VacationRow,
} from '../types/models.js';
import { AppError } from '../utils/AppError.js';
import { getTodayIsoDate, isValidIsoDate } from '../utils/validation.js';

function mapVacationRow(row: VacationRow): VacationDto {
  return {
    id: row.id,
    destination: row.destination,
    description: row.description,
    startDate: String(row.start_date).slice(0, 10),
    endDate: String(row.end_date).slice(0, 10),
    price: Number(row.price),
    imageName: row.image_name,
    likesCount: Number(row.likes_count ?? 0),
    isLiked: Boolean(row.is_liked),
  };
}

export async function getVacations(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user!.id;
    const rawPage = Number(req.query.page ?? 1);
    const rawLimit = Number(req.query.limit ?? 9);
    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 && rawLimit <= 50 ? rawLimit : 9;
    const rawFilter = String(req.query.filter ?? 'all').toLowerCase();

    const validFilters: VacationFilter[] = ['all', 'liked', 'active', 'upcoming'];
    const filter: VacationFilter = validFilters.includes(rawFilter as VacationFilter)
      ? (rawFilter as VacationFilter)
      : 'all';

    const today = getTodayIsoDate();
    const whereClauses: string[] = [];
    const whereParams: Array<string | number> = [];

    if (filter === 'liked') {
      whereClauses.push(
        'EXISTS (SELECT 1 FROM likes ul WHERE ul.vacation_id = v.id AND ul.user_id = ?)'
      );
      whereParams.push(userId);
    } else if (filter === 'active') {
      whereClauses.push('v.start_date <= ? AND v.end_date >= ?');
      whereParams.push(today, today);
    } else if (filter === 'upcoming') {
      whereClauses.push('v.start_date > ?');
      whereParams.push(today);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM vacations v ${whereSql}`,
      whereParams
    );
    const totalItems = Number(countRows[0]?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;

    const querySql = `
      SELECT
        v.id,
        v.destination,
        v.description,
        v.start_date,
        v.end_date,
        v.price,
        v.image_name,
        COUNT(l.user_id) AS likes_count,
        MAX(CASE WHEN l.user_id = ? THEN 1 ELSE 0 END) AS is_liked
      FROM vacations v
      LEFT JOIN likes l ON l.vacation_id = v.id
      ${whereSql}
      GROUP BY v.id
      ORDER BY v.start_date ASC, v.id ASC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query<VacationRow[]>(querySql, [
      userId,
      ...whereParams,
      limit,
      offset,
    ]);

    const response: PaginatedVacationsResponse = {
      vacations: rows.map(mapVacationRow),
      pagination: {
        page: safePage,
        limit,
        totalItems,
        totalPages,
      },
    };

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
}

export async function getVacationById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const vacationId = Number(req.params.id);
    if (!Number.isInteger(vacationId) || vacationId <= 0) {
      throw new AppError(400, 'Invalid vacation ID.');
    }

    const userId = req.user!.id;
    const [rows] = await pool.query<VacationRow[]>(
      `
      SELECT
        v.id,
        v.destination,
        v.description,
        v.start_date,
        v.end_date,
        v.price,
        v.image_name,
        COUNT(l.user_id) AS likes_count,
        MAX(CASE WHEN l.user_id = ? THEN 1 ELSE 0 END) AS is_liked
      FROM vacations v
      LEFT JOIN likes l ON l.vacation_id = v.id
      WHERE v.id = ?
      GROUP BY v.id
      `,
      [userId, vacationId]
    );

    if (rows.length === 0) {
      throw new AppError(404, 'Vacation not found.');
    }

    res.status(200).json(mapVacationRow(rows[0]));
  } catch (err) {
    next(err);
  }
}

export async function createVacation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const uploadedFileName = req.file?.filename;

  try {
    const destination = String(req.body?.destination ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    const startDate = String(req.body?.startDate ?? '').trim();
    const endDate = String(req.body?.endDate ?? '').trim();
    const rawPrice = String(req.body?.price ?? '').trim();

    if (!destination || !description || !startDate || !endDate || rawPrice === '') {
      throw new AppError(400, 'All fields are required.');
    }

    if (!uploadedFileName) {
      throw new AppError(400, 'Cover image is required.');
    }

    if (destination.length > 100) {
      throw new AppError(400, 'Destination must not exceed 100 characters.');
    }

    const price = Number(rawPrice);
    if (!Number.isFinite(price) || price < 0 || price > 10000) {
      throw new AppError(
        400,
        'Price cannot be negative and must not exceed 10,000.'
      );
    }

    if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
      throw new AppError(400, 'Start date and end date must be valid YYYY-MM-DD dates.');
    }

    const today = getTodayIsoDate();
    if (startDate < today) {
      throw new AppError(400, 'Past dates are not allowed when adding a new vacation.');
    }

    if (endDate < startDate) {
      throw new AppError(400, 'End date cannot be earlier than start date.');
    }

    // Store ONLY the filename (including extension) in the database
    const cleanImageName = path.basename(uploadedFileName);

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO vacations (destination, description, start_date, end_date, price, image_name)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [destination, description, startDate, endDate, price, cleanImageName]
    );

    const created: VacationDto = {
      id: result.insertId,
      destination,
      description,
      startDate,
      endDate,
      price,
      imageName: cleanImageName,
      likesCount: 0,
      isLiked: false,
    };

    res.status(201).json(created);
  } catch (err) {
    if (uploadedFileName) {
      await deleteUploadedFile(uploadedFileName);
    }
    next(err);
  }
}

export async function updateVacation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const uploadedFileName = req.file?.filename;

  try {
    const vacationId = Number(req.params.id);
    if (!Number.isInteger(vacationId) || vacationId <= 0) {
      throw new AppError(400, 'Invalid vacation ID.');
    }

    const [existingRows] = await pool.query<VacationRow[]>(
      'SELECT * FROM vacations WHERE id = ? LIMIT 1',
      [vacationId]
    );

    if (existingRows.length === 0) {
      throw new AppError(404, 'Vacation not found.');
    }

    const existing = existingRows[0];

    const destination = String(req.body?.destination ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    const startDate = String(req.body?.startDate ?? '').trim();
    const endDate = String(req.body?.endDate ?? '').trim();
    const rawPrice = String(req.body?.price ?? '').trim();

    if (!destination || !description || !startDate || !endDate || rawPrice === '') {
      throw new AppError(
        400,
        'All fields (destination, description, start date, end date, price) are required.'
      );
    }

    if (destination.length > 100) {
      throw new AppError(400, 'Destination must not exceed 100 characters.');
    }

    const price = Number(rawPrice);
    if (!Number.isFinite(price) || price < 0 || price > 10000) {
      throw new AppError(
        400,
        'Price cannot be negative and must not exceed 10,000.'
      );
    }

    if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
      throw new AppError(400, 'Start date and end date must be valid YYYY-MM-DD dates.');
    }

    // Note: Past dates ARE allowed when editing an existing vacation (PDF page 9)
    if (endDate < startDate) {
      throw new AppError(400, 'End date cannot be earlier than start date.');
    }

    const nextImageName = uploadedFileName
      ? path.basename(uploadedFileName)
      : existing.image_name;

    await pool.query(
      `UPDATE vacations
       SET destination = ?, description = ?, start_date = ?, end_date = ?, price = ?, image_name = ?
       WHERE id = ?`,
      [destination, description, startDate, endDate, price, nextImageName, vacationId]
    );

    if (uploadedFileName && existing.image_name !== nextImageName) {
      await deleteUploadedFile(existing.image_name);
    }

    const [likesRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM likes WHERE vacation_id = ?',
      [vacationId]
    );

    const updated: VacationDto = {
      id: vacationId,
      destination,
      description,
      startDate,
      endDate,
      price,
      imageName: nextImageName,
      likesCount: Number(likesRows[0]?.cnt ?? 0),
      isLiked: false,
    };

    res.status(200).json(updated);
  } catch (err) {
    if (uploadedFileName) {
      await deleteUploadedFile(uploadedFileName);
    }
    next(err);
  }
}

export async function deleteVacation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const vacationId = Number(req.params.id);
    if (!Number.isInteger(vacationId) || vacationId <= 0) {
      throw new AppError(400, 'Invalid vacation ID.');
    }

    const [existingRows] = await pool.query<VacationRow[]>(
      'SELECT id, image_name FROM vacations WHERE id = ? LIMIT 1',
      [vacationId]
    );

    if (existingRows.length === 0) {
      throw new AppError(404, 'Vacation not found.');
    }

    const imageName = existingRows[0].image_name;

    await pool.query('DELETE FROM vacations WHERE id = ?', [vacationId]);
    await deleteUploadedFile(imageName);

    res.status(200).json({
      id: vacationId,
      message: 'Vacation deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export function getVacationImage(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const rawName = String(req.params.imageName ?? '');
    const safeName = path.basename(rawName);
    if (!safeName || safeName !== rawName) {
      throw new AppError(400, 'Invalid image filename.');
    }

    const imagePath = path.join(env.uploadsDir, safeName);
    if (!fs.existsSync(imagePath)) {
      throw new AppError(404, 'Vacation image not found.');
    }

    res.sendFile(imagePath);
  } catch (err) {
    next(err);
  }
}
