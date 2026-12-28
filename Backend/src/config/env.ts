import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Backend/.env first, then fallback to root .env if present
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export interface EnvConfig {
  port: number;
  nodeEnv: string;
  dbHost: string;
  dbPort: number;
  dbUser: string;
  dbPassword: string;
  dbName: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigins: string[];
  geminiApiKey: string;
  geminiModel: string;
  uploadsDir: string;
}

const rawCors = process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:3000,http://localhost:80,http://localhost';

export const env: EnvConfig = {
  port: Number(process.env.PORT || process.env.BACKEND_PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  dbHost: process.env.DB_HOST || 'localhost',
  dbPort: Number(process.env.DB_PORT || 3306),
  dbUser: process.env.DB_USER || 'root',
  dbPassword: process.env.DB_PASSWORD || '',
  dbName: process.env.DB_NAME || 'vacations_db',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_fallback_secret_change_in_env',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  corsOrigins: rawCors.split(',').map((origin) => origin.trim()).filter(Boolean),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
  uploadsDir: path.resolve(__dirname, '../../uploads'),
};
