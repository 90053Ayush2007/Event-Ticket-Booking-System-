import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp, type AppInstance } from '../../src/app.js';
import type { Clock } from '../../src/domain/clock.js';

describe('API: Bookings & Cancellation (/api/events/:id/book, /api/bookings)', () => {
  let tempDir: string;
  let appCtx: AppInstance;
  let currentNow: Date;
  let adminToken: string;
  let userOneToken: string;
  let userTwoToken: string;
  let upcomingEventId: string;
  let pastEventId: string;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eventhub-bookings-'));
    currentNow = new Date('2026-12-13T12:00:00.000Z');
    const mutableClock: Clock = { now: () => currentNow };

    appCtx = createApp({
      databasePath: path.join(tempDir, 'test.db'),
      jwtSecret: 'test-jwt-secret',
      adminInviteCode: 'ADMIN_SECRET',
      clock: mutableClock
    });

    const adminReg = await request(appCtx.app).post('/api/auth/register').send({
      name: 'Admin',
      email: 'admin@test.com',
      password: 'Password123',
      role: 'admin',
      adminInviteCode: 'ADMIN_SECRET'
    });
    adminToken = adminReg.body.token;

    const u1 = await request(appCtx.app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@test.com',
      password: 'Password123'
    });
    userOneToken = u1.body.token;

    const u2 = await request(appCtx.app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@test.com',
      password: 'Password123'
    });
    userTwoToken = u2.body.token;

    const upcomingRes = await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'LIVE-01',
        name: 'Future Symphony',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: '2026-12-20T20:00:00.000Z',
        ticketPrice: 49.99,
        seatsAvailable: 5
      });
    upcomingEventId = upcomingRes.body.event.id;

    const pastRes = await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'OLD-01',
        name: 'Past Event',
        venue: 'Old Hall',
        category: 'theatre',
        dateTime: '2026-12-10T20:00:00.000Z',
        ticketPrice: 30,
        seatsAvailable: 10
      });
    pastEventId = pastRes.body.event.id;
  });

  afterEach(() => {
    appCtx.db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('books valid tickets, locks price at booking time, and decrements seatsAvailable', async () => {
    const bookRes = await request(appCtx.app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 3 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking).toMatchObject({
      tickets: 3,
      unitPrice: 49.99,
      totalPrice: 149.97,
      status: 'confirmed',
      eventCode: 'LIVE-01'
    });
    expect(bookRes.body.event.seatsAvailable).toBe(2);

    // Even if admin updates ticket price later, existing booking preserves original totalPrice
    await request(appCtx.app)
      .put(`/api/events/${upcomingEventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 120 });

    const myBookings = await request(appCtx.app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.bookings).toHaveLength(1);
    expect(myBookings.body.bookings[0].totalPrice).toBe(149.97);
  });

  it('rejects invalid ticket counts, over-capacity bookings, and past events without altering seats', async () => {
    const zeroRes = await request(appCtx.app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 0 });
    expect(zeroRes.status).toBe(400);

    const floatRes = await request(appCtx.app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 1.5 });
    expect(floatRes.status).toBe(400);

    const overRes = await request(appCtx.app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 6 });
    expect(overRes.status).toBe(409);

    const pastRes = await request(appCtx.app)
      .post(`/api/events/${pastEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 1 });
    expect(pastRes.status).toBe(400);

    // Verify seats remained untouched
    const evtCheck = await request(appCtx.app)
      .get(`/api/events/${upcomingEventId}`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(evtCheck.body.event.seatsAvailable).toBe(5);
  });

  it('enforces booking cancellation ownership, single-cancel idempotency, and start-time cutoff', async () => {
    const bookRes = await request(appCtx.app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 2 });
    const bookingId = bookRes.body.booking.id;

    // Another user (and even admin) cannot cancel userOne's booking
    const otherCancel = await request(appCtx.app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userTwoToken}`);
    expect(otherCancel.status).toBe(403);

    const adminCancel = await request(appCtx.app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminCancel.status).toBe(403);

    // UserOne cancels successfully and restores seats
    const cancelRes = await request(appCtx.app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');

    const evtAfterCancel = await request(appCtx.app)
      .get(`/api/events/${upcomingEventId}`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(evtAfterCancel.body.event.seatsAvailable).toBe(5);

    // Second cancel attempt must fail and must NOT double-increment seats
    const secondCancel = await request(appCtx.app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(secondCancel.status).toBe(409);

    const evtAfterSecondCancel = await request(appCtx.app)
      .get(`/api/events/${upcomingEventId}`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(evtAfterSecondCancel.body.event.seatsAvailable).toBe(5);

    // Book again, then advance clock past event start -> cancellation must be rejected
    const secondBook = await request(appCtx.app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 1 });
    currentNow = new Date('2026-12-20T20:05:00.000Z');

    const lateCancel = await request(appCtx.app)
      .post(`/api/bookings/${secondBook.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(lateCancel.status).toBe(400);
  });

  it('GET /api/bookings/me isolates bookings per logged-in user', async () => {
    await request(appCtx.app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 1 });

    const userTwoList = await request(appCtx.app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userTwoToken}`);

    expect(userTwoList.status).toBe(200);
    expect(userTwoList.body.bookings).toEqual([]);
  });
});
