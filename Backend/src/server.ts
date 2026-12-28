import { createApp } from './app.js';
import { initializeDatabase, pool } from './config/db.js';
import { env } from './config/env.js';

async function bootstrap(): Promise<void> {
  await initializeDatabase();

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(
      `[Server] Vacation Management Backend running on http://localhost:${env.port}`
    );
  });

  const shutdown = async (signal: string) => {
    console.log(`[Server] Received ${signal}. Closing HTTP server and DB pool...`);
    server.close(async () => {
      await pool.end().catch(() => undefined);
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('[Server] Failed to start backend server:', err);
  process.exit(1);
});
