import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../domain/errors.js';
import type { BookingService } from '../services/bookingService.js';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  bookForEvent = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const result = this.bookingService.bookTickets(
        req.user.id,
        String(req.params.id),
        req.body ?? {}
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  listMyBookings = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookings = this.bookingService.getUserBookings(req.user.id);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const result = this.bookingService.cancelBooking(req.user.id, String(req.params.id));
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };
}
