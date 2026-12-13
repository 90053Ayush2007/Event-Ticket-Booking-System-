import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp, type AppInstance } from '../../src/app.js';
import type { Clock } from '../../src/domain/clock.js';

describe('API: Events (/api/events)', () => {
  let tempDir: string;
  let appCtx: AppInstance;
  let adminToken: string;
  let userToken: string;
  const fixedNow = new Date('2026-12-13T12:00:00.000Z');
  const fixedClock: Clock = { now: () => fixedNow };

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eventhub-events-'));
    appCtx = createApp({
      databasePath: path.join(tempDir, 'test.db'),
      jwtSecret: 'test-jwt-secret',
      adminInviteCode: 'ADMIN_SECRET',
      clock: fixedClock
    });

    const adminReg = await request(appCtx.app).post('/api/auth/register').send({
      name: 'Admin One',
      email: 'admin@eventhub.test',
      password: 'Password123',
      role: 'admin',
      adminInviteCode: 'ADMIN_SECRET'
    });
    adminToken = adminReg.body.token;

    const userReg = await request(appCtx.app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@eventhub.test',
      password: 'Password123'
    });
    userToken = userReg.body.token;
  });

  afterEach(() => {
    appCtx.db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  const sampleEvent = {
    eventCode: 'ROCK-2026',
    name: 'Midnight Electric Concert',
    venue: 'Starlight Stadium',
    category: 'concert',
    dateTime: '2026-12-25T20:00:00.000Z',
    ticketPrice: 89.99,
    seatsAvailable: 200,
    description: 'High-energy arena tour'
  };

  it('rejects unauthenticated access to GET /api/events and non-admin mutations', async () => {
    const unauth = await request(appCtx.app).get('/api/events');
    expect(unauth.status).toBe(401);

    const userCreate = await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(sampleEvent);
    expect(userCreate.status).toBe(403);
  });

  it('allows Admin to create events and enforces unique eventCode', async () => {
    const created = await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);

    expect(created.status).toBe(201);
    expect(created.body.event).toMatchObject({
      eventCode: 'ROCK-2026',
      name: 'Midnight Electric Concert',
      ticketPrice: 89.99,
      seatsAvailable: 200
    });

    const dup = await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleEvent, eventCode: 'rock-2026', name: 'Different Name' });
    expect(dup.status).toBe(409);
  });

  it('GET /api/events lists only upcoming events ordered chronologically', async () => {
    await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleEvent, eventCode: 'PAST-01', dateTime: '2026-12-01T18:00:00.000Z' });

    await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleEvent, eventCode: 'LATER-02', dateTime: '2026-12-28T18:00:00.000Z' });

    await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleEvent, eventCode: 'SOON-01', dateTime: '2026-12-18T18:00:00.000Z' });

    const listRes = await request(appCtx.app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'SOON-01',
      'LATER-02'
    ]);
  });

  it('GET /api/events/search filters by name, venue, category, date range, and price range', async () => {
    const eventsToSeed = [
      {
        eventCode: 'C-01',
        name: 'Indie Synth Night',
        venue: 'Echo Hall',
        category: 'concert',
        dateTime: '2026-12-20T20:00:00.000Z',
        ticketPrice: 40,
        seatsAvailable: 50
      },
      {
        eventCode: 'T-02',
        name: 'Hamlet Modern Stage',
        venue: 'Royal Theatre',
        category: 'theatre',
        dateTime: '2026-12-22T19:00:00.000Z',
        ticketPrice: 85,
        seatsAvailable: 30
      },
      {
        eventCode: 'S-03',
        name: 'City Championship Finals',
        venue: 'Metro Arena',
        category: 'sports',
        dateTime: '2026-12-29T17:00:00.000Z',
        ticketPrice: 150,
        seatsAvailable: 0
      }
    ];

    for (const evt of eventsToSeed) {
      await request(appCtx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(evt);
    }

    const byName = await request(appCtx.app)
      .get('/api/events/search?name=hamlet')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byName.status).toBe(200);
    expect(byName.body.events).toHaveLength(1);
    expect(byName.body.events[0].eventCode).toBe('T-02');

    const byVenue = await request(appCtx.app)
      .get('/api/events/search?venue=echo')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byVenue.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['C-01']);

    const byCategory = await request(appCtx.app)
      .get('/api/events/search?category=sports')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byCategory.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['S-03']);

    const byPriceRange = await request(appCtx.app)
      .get('/api/events/search?minPrice=35&maxPrice=90')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byPriceRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'C-01',
      'T-02'
    ]);

    const byDateRange = await request(appCtx.app)
      .get('/api/events/search?startDate=2026-12-21&endDate=2026-12-23')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byDateRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['T-02']);

    // Create an Indian event and verify region filtering (india vs outside_india)
    await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'IND-04',
        name: 'Mumbai Symphony Live',
        venue: 'NMACC, Mumbai, India',
        category: 'concert',
        dateTime: '2026-12-27T19:30:00.000Z',
        ticketPrice: 60,
        seatsAvailable: 80,
        region: 'india'
      });

    const inIndia = await request(appCtx.app)
      .get('/api/events/search?region=india')
      .set('Authorization', `Bearer ${userToken}`);
    expect(inIndia.status).toBe(200);
    expect(inIndia.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['IND-04']);

    const outsideIndia = await request(appCtx.app)
      .get('/api/events/search?region=outside_india')
      .set('Authorization', `Bearer ${userToken}`);
    expect(outsideIndia.status).toBe(200);
    expect(outsideIndia.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'C-01',
      'T-02',
      'S-03'
    ]);
  });

  it('PUT /api/events/:id updates event details, permits keeping own code, and blocks duplicate codes', async () => {
    const first = await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleEvent, eventCode: 'EVT-A' });

    await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...sampleEvent, eventCode: 'EVT-B' });

    const idA = first.body.event.id;

    // Updating event A keeping its own eventCode 'EVT-A' must succeed
    const sameCodeUpdate = await request(appCtx.app)
      .put(`/api/events/${idA}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT-A', name: 'Updated Concert Name', ticketPrice: 95 });
    expect(sameCodeUpdate.status).toBe(200);
    expect(sameCodeUpdate.body.event.name).toBe('Updated Concert Name');

    // Updating event A to event B's code must be rejected with 409
    const conflictUpdate = await request(appCtx.app)
      .put(`/api/events/${idA}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'evt-b' });
    expect(conflictUpdate.status).toBe(409);
  });

  it('POST /api/events/:id/add-seats and DELETE /api/events/:id enforce admin role and bounds', async () => {
    const created = await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(sampleEvent);
    const eventId = created.body.event.id;

    const userAddSeats = await request(appCtx.app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });
    expect(userAddSeats.status).toBe(403);

    const badSeats = await request(appCtx.app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 0 });
    expect(badSeats.status).toBe(400);

    const added = await request(appCtx.app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(added.status).toBe(200);
    expect(added.body.event.seatsAvailable).toBe(250);
    expect(added.body.event.totalSeats).toBe(250);

    const userDelete = await request(appCtx.app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userDelete.status).toBe(403);

    const adminDelete = await request(appCtx.app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDelete.status).toBe(200);

    const afterDelete = await request(appCtx.app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(afterDelete.status).toBe(404);
  });
});
