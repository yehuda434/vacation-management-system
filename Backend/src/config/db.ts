import mysql, { Pool, RowDataPacket } from 'mysql2/promise';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const pool: Pool = mysql.createPool({
  host: env.dbHost,
  port: env.dbPort,
  user: env.dbUser,
  password: env.dbPassword,
  database: env.dbName,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
  charset: 'utf8mb4',
});

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function initializeDatabase(maxRetries = 20, delayMs = 2000): Promise<void> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const bootstrapConn = await mysql.createConnection({
        host: env.dbHost,
        port: env.dbPort,
        user: env.dbUser,
        password: env.dbPassword,
        multipleStatements: true,
        charset: 'utf8mb4',
      });

      try {
        await bootstrapConn.query(
          `CREATE DATABASE IF NOT EXISTS \`${env.dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
        );
        await bootstrapConn.query(`USE \`${env.dbName}\`;`);

        const [tables] = await bootstrapConn.query<RowDataPacket[]>(
          `SHOW TABLES LIKE 'vacations';`
        );

        let needsSeed = tables.length === 0;
        if (!needsSeed) {
          const [countRows] = await bootstrapConn.query<RowDataPacket[]>(
            `SELECT COUNT(*) AS cnt FROM vacations;`
          );
          needsSeed = Number(countRows[0]?.cnt || 0) === 0;
        }

        if (needsSeed) {
          const candidates = [
            path.resolve(__dirname, '../../../Database/vacations_db.sql'),
            path.resolve(__dirname, '../../Database/vacations_db.sql'),
          ];

          for (const sqlPath of candidates) {
            try {
              const sqlContent = await fs.readFile(sqlPath, 'utf8');
              await bootstrapConn.query(sqlContent);
              console.log(`[DB] Initialized and seeded database from ${sqlPath}`);
              break;
            } catch {
              // Try next candidate path
            }
          }
        }
      } finally {
        await bootstrapConn.end();
      }

      // Verify pool query succeeds
      await pool.query('SELECT 1');
      console.log(`[DB] Connected to MySQL (${env.dbHost}:${env.dbPort}/${env.dbName})`);
      return;
    } catch (err) {
      lastError = err;
      console.warn(
        `[DB] Connection attempt ${attempt}/${maxRetries} failed. Retrying in ${delayMs}ms...`
      );
      await sleep(delayMs);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to connect to MySQL database.');
}
