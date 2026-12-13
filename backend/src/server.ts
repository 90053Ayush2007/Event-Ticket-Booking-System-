import path from 'node:path';
import dotenv from 'dotenv';
import { createApp } from './app.js';
import { ensureSeedPacks } from './seed.js';

dotenv.config();

const PORT = Number(process.env.PORT ?? 4000);
const DATABASE_PATH = process.env.DATABASE_PATH ?? './data/eventhub.db';
const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-eventhub-secret-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '24h';
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
const ADMIN_INVITE_CODE = process.env.ADMIN_INVITE_CODE ?? '';
const SHOULD_SERVE_FRONTEND =
  process.env.NODE_ENV === 'production' || process.env.SERVE_FRONTEND === 'true';
const FRONTEND_DIST_PATH = SHOULD_SERVE_FRONTEND
  ? (process.env.FRONTEND_DIST_PATH ?? path.resolve(import.meta.dirname, '../../frontend/dist'))
  : undefined;

async function start(): Promise<void> {
  const appCtx = createApp({
    databasePath: DATABASE_PATH,
    jwtSecret: JWT_SECRET,
    jwtExpiresIn: JWT_EXPIRES_IN,
    corsOrigin: CORS_ORIGIN,
    adminInviteCode: ADMIN_INVITE_CODE,
    frontendDistPath: FRONTEND_DIST_PATH
  });

  if (process.env.AUTO_SEED !== 'false') {
    await ensureSeedPacks(appCtx);
  }

  const server = appCtx.app.listen(PORT, '0.0.0.0', () => {
    console.log(`EventHub API listening on http://localhost:${PORT}`);
    console.log(`Swagger API docs available at http://localhost:${PORT}/api/docs`);
  });

  const shutdown = () => {
    server.close(() => {
      appCtx.db.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
