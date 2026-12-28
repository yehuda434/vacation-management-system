import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { RowDataPacket } from 'mysql2';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

if (!fs.existsSync(env.uploadsDir)) {
  fs.mkdirSync(env.uploadsDir, { recursive: true });
}

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

const SEEDED_IMAGES = new Set([
  'santorini.jpg',
  'lisbon.jpg',
  'swiss-alps.jpg',
  'phuket.jpg',
  'maldives.jpg',
  'rome.jpg',
  'paris.jpg',
  'tokyo.jpg',
  'rhodes.jpg',
  'amsterdam.jpg',
  'barcelona.jpg',
  'corfu.jpg',
  'lahaina.jpg',
  'hilo.jpg',
  'montego-bay.jpg',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, env.uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.jpg';
    const uniqueName = `vacation-${crypto.randomUUID()}${safeExt}`;
    cb(null, uniqueName);
  },
});

export const uploadVacationImage = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const isImageMime = file.mimetype.startsWith('image/');
    if (!isImageMime || !ALLOWED_EXTENSIONS.has(ext)) {
      cb(
        new AppError(
          400,
          'Invalid image format. Allowed formats: JPG, JPEG, PNG, WEBP, GIF.'
        )
      );
      return;
    }
    cb(null, true);
  },
});

export async function deleteUploadedFile(fileName: string | undefined): Promise<void> {
  if (!fileName) return;
  const safeBaseName = path.basename(fileName);
  if (SEEDED_IMAGES.has(safeBaseName)) return;

  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM vacations WHERE image_name = ?',
      [safeBaseName]
    );
    if (Number(rows[0]?.cnt || 0) > 0) {
      return;
    }
  } catch {
    // Proceed with best-effort cleanup on validation failure
  }

  const fullPath = path.join(env.uploadsDir, safeBaseName);
  try {
    await fsPromises.unlink(fullPath);
  } catch {
    // Ignore if already deleted
  }
}
