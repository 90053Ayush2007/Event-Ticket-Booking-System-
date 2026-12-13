import { Router, type RequestHandler } from 'express';
import type { BookingController } from '../controllers/bookingController.js';
import type { EventController } from '../controllers/eventController.js';

export function createEventRouter(
  controller: EventController,
  bookingController: BookingController,
  requireAuth: RequestHandler,
  requireAdmin: RequestHandler
): Router {
  const router = Router();

  // All /api/events routes require a valid JWT token
  router.use(requireAuth);

  // Static sub-routes must be registered before parameterized /:id
  router.get('/search', controller.search);
  router.get('/admin/all', requireAdmin, controller.listAllAdmin);

  router.get('/', controller.listUpcoming);
  router.post('/', requireAdmin, controller.create);
  router.get('/:id', controller.getById);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.remove);
  router.post('/:id/add-seats', requireAdmin, controller.addSeats);
  router.post('/:id/book', bookingController.bookForEvent);

  return router;
}
