import { Request, Response, NextFunction } from 'express';
import { pool } from '../config/db.js';
import { VacationReportItem, VacationReportRow } from '../types/models.js';

function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

async function fetchVacationLikesReport(): Promise<VacationReportItem[]> {
  const [rows] = await pool.query<VacationReportRow[]>(
    `
    SELECT
      v.id,
      v.destination,
      COUNT(l.user_id) AS likes
    FROM vacations v
    LEFT JOIN likes l ON l.vacation_id = v.id
    GROUP BY v.id, v.destination
    ORDER BY v.start_date ASC, v.id ASC
    `
  );

  return rows.map((row) => ({
    id: row.id,
    destination: row.destination,
    likes: Number(row.likes ?? 0),
  }));
}

export async function getLikesReport(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const report = await fetchVacationLikesReport();
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
}

export async function exportLikesCsv(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const report = await fetchVacationLikesReport();

    const lines: string[] = ['Destination,Likes'];
    for (const item of report) {
      lines.push(`${escapeCsvField(item.destination)},${item.likes}`);
    }

    // Prepend UTF-8 BOM (\uFEFF) so Microsoft Excel opens Unicode/Hebrew/UTF-8 properly
    const csvContent = `\uFEFF${lines.join('\r\n')}\r\n`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="Vacation Likes.csv"');
    res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
}
