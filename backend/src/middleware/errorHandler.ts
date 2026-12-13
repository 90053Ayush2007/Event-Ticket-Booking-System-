import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../domain/errors.js';

/**
 * Centralized Express error handler mapping domain errors to consistent JSON payloads.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code
    });
    return;
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    res.status(400).json({
      error: 'Invalid JSON request body',
      code: 'INVALID_JSON'
    });
    return;
  }

  console.error('[Unhandled Error]', err);
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_SERVER_ERROR'
  });
}
