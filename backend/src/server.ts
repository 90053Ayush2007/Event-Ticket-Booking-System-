import dotenv from 'dotenv';
import { createApp } from './app.js';
import { seedDatabase } from './seed.js';

dotenv.config();

const PORT = Number(process.env.PORT ?? 4000);
const DATABASE_PATH = process.env.DATABASE_PATH ?? './data/eventhub.db';
const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-eventhub-secret-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '24h';
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
const ADMIN_INVITE_CODE = process.env.ADMIN_INVITE_CODE ?? '';

async function start(): Promise<void> {
  const appCtx = createApp({
    databasePath: DATABASE_PATH,
    jwtSecret: JWT_SECRET,
    jwtExpiresIn: JWT_EXPIRES_IN,
    corsOrigin: CORS_ORIGIN,
    adminInviteCode: ADMIN_INVITE_CODE
  });

  if (process.env.AUTO_SEED !== 'false' && appCtx.userRepository.countUsers() === 0) {
    await seedDatabase(appCtx);
    console.log('Initialized empty database with demo users and sample events.');
  }

  const server = appCtx.app.listen(PORT, () => {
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
