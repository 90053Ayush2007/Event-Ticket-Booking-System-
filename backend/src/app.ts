import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import type Database from 'better-sqlite3';
import { SystemClock, type Clock } from './domain/clock.js';
import { openApiSpec } from './docs/openapi.js';
import { openDatabase } from './repositories/database.js';
import { SqliteUserRepository } from './repositories/userRepository.js';
import { SqliteEventRepository } from './repositories/eventRepository.js';
import { SqliteBookingRepository } from './repositories/bookingRepository.js';
import { BcryptPasswordHasher, JwtTokenProvider } from './services/security.js';
import { AuthService } from './services/authService.js';
import { EventService } from './services/eventService.js';
import { BookingService } from './services/bookingService.js';
import { AuthController } from './controllers/authController.js';
import { EventController } from './controllers/eventController.js';
import { BookingController } from './controllers/bookingController.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { createBookingRouter } from './routes/bookingRoutes.js';
import { createAuthMiddleware, requireAdmin } from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';

export interface CreateAppOptions {
  databasePath: string;
  jwtSecret: string;
  jwtExpiresIn?: string;
  corsOrigin?: string;
  adminInviteCode?: string;
  clock?: Clock;
  bcryptRounds?: number;
  frontendDistPath?: string;
}

export interface AppInstance {
  app: Express;
  db: Database.Database;
  userRepository: SqliteUserRepository;
  eventRepository: SqliteEventRepository;
  bookingRepository: SqliteBookingRepository;
  passwordHasher: BcryptPasswordHasher;
}

/**
 * Composes Express application dependencies via constructor injection for clean testability.
 */
export function createApp(options: CreateAppOptions): AppInstance {
  const db = openDatabase(options.databasePath);
  const clock = options.clock ?? new SystemClock();

  const userRepository = new SqliteUserRepository(db);
  const eventRepository = new SqliteEventRepository(db);
  const bookingRepository = new SqliteBookingRepository(db);

  const passwordHasher = new BcryptPasswordHasher(options.bcryptRounds ?? 10);
  const tokenProvider = new JwtTokenProvider(
    options.jwtSecret,
    options.jwtExpiresIn ?? '24h'
  );

  const authService = new AuthService(
    userRepository,
    passwordHasher,
    tokenProvider,
    options.adminInviteCode ?? ''
  );
  const eventService = new EventService(eventRepository, clock);
  const bookingService = new BookingService(bookingRepository, eventRepository, clock);

  const requireAuth = createAuthMiddleware(tokenProvider);
  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  const app = express();
  app.use(
    helmet({
      contentSecurityPolicy: false
    })
  );
  app.use(
    cors({
      origin: options.corsOrigin ? options.corsOrigin.split(',').map((s) => s.trim()) : true,
      credentials: true
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: clock.now().toISOString() });
  });

  app.get('/api/docs.json', (_req, res) => {
    res.status(200).json(openApiSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use('/api/auth', createAuthRouter(authController, requireAuth));
  app.use(
    '/api/events',
    createEventRouter(eventController, bookingController, requireAuth, requireAdmin)
  );
  app.use('/api/bookings', createBookingRouter(bookingController, requireAuth));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint not found', code: 'ROUTE_NOT_FOUND' });
  });

  if (options.frontendDistPath) {
    const resolvedDist = path.resolve(options.frontendDistPath);
    const indexHtml = path.join(resolvedDist, 'index.html');
    if (fs.existsSync(indexHtml)) {
      app.use(express.static(resolvedDist));
      app.get('*', (_req, res) => {
        res.sendFile(indexHtml);
      });
    }
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found', code: 'ROUTE_NOT_FOUND' });
  });

  app.use(errorHandler);

  return {
    app,
    db,
    userRepository,
    eventRepository,
    bookingRepository,
    passwordHasher
  };
}
