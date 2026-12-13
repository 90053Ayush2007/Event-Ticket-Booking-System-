import type { NextFunction, Request, Response } from 'express';
import type { EventService, SearchEventsQuery } from '../services/eventService.js';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.createEvent(req.body ?? {});
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  listUpcoming = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const events = this.eventService.listUpcomingEvents();
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  listAllAdmin = (_req: Request, res: Response, next: NextFunction): void => {
    try {
      const events = this.eventService.listAllEventsForAdmin();
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  getById = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.getEventById(String(req.params.id));
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  search = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const allowPast = req.user?.role === 'admin';
      const events = this.eventService.searchEvents(req.query as SearchEventsQuery, allowPast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.updateEvent(String(req.params.id), req.body ?? {});
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  addSeats = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.addSeats(String(req.params.id), req.body ?? {});
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const id = String(req.params.id);
      this.eventService.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully', id });
    } catch (err) {
      next(err);
    }
  };
}
