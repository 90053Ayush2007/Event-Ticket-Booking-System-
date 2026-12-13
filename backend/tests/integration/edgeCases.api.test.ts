import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp, type AppInstance } from '../../src/app.js';
import { ensureSeedPacks, seedDatabase } from '../../src/seed.js';

describe('API: Edge Cases, Error Handling, Docs & Seed', () => {
  let tempDir: string;
  let appCtx: AppInstance;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eventhub-edge-'));
    appCtx = createApp({
      databasePath: path.join(tempDir, 'test.db'),
      jwtSecret: 'test-jwt-secret',
      adminInviteCode: 'ADMIN_SECRET',
      clock: { now: () => new Date('2026-12-13T12:00:00.000Z') }
    });
  });

  afterEach(() => {
    appCtx.db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('returns 200 on /api/health and serves OpenAPI spec at /api/docs.json', async () => {
    const health = await request(appCtx.app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const spec = await request(appCtx.app).get('/api/docs.json');
    expect(spec.status).toBe(200);
    expect(spec.body.openapi).toBe('3.0.3');
    expect(spec.body.paths['/api/events/{id}/book']).toBeDefined();
  });

  it('returns 400 on malformed JSON and 401 on invalid/tampered JWT', async () => {
    const badJson = await request(appCtx.app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "broken');
    expect(badJson.status).toBe(400);
    expect(badJson.body.code).toBe('INVALID_JSON');

    const badJwt = await request(appCtx.app)
      .get('/api/events')
      .set('Authorization', 'Bearer not.a.valid.jwt');
    expect(badJwt.status).toBe(401);
  });

  it('handles 404 cleanly on missing event/booking resources and supports advanced search sort/filter', async () => {
    await seedDatabase(appCtx);

    const loginAdmin = await request(appCtx.app).post('/api/auth/login').send({
      email: 'admin@eventhub.local',
      password: 'Admin@123'
    });
    expect(loginAdmin.status).toBe(200);
    const adminToken = loginAdmin.body.token;

    const missingBook = await request(appCtx.app)
      .post('/api/events/non-existent-id/book')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ tickets: 1 });
    expect(missingBook.status).toBe(404);

    const missingCancel = await request(appCtx.app)
      .post('/api/bookings/non-existent-id/cancel')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(missingCancel.status).toBe(404);

    const missingAddSeats = await request(appCtx.app)
      .post('/api/events/non-existent-id/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(missingAddSeats.status).toBe(404);

    const missingDelete = await request(appCtx.app)
      .delete('/api/events/non-existent-id')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(missingDelete.status).toBe(404);

    // Search with availableOnly, multi-category, and price_desc sort
    const searchRes = await request(appCtx.app)
      .get('/api/events/search?category=concert,theatre&availableOnly=true&sort=price_desc')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(searchRes.status).toBe(200);
    const prices = searchRes.body.events.map((e: { ticketPrice: number }) => e.ticketPrice);
    expect(prices.length).toBeGreaterThan(1);
    expect(prices).toEqual([...prices].sort((a: number, b: number) => b - a));
    expect(searchRes.body.events.every((e: { seatsAvailable: number }) => e.seatsAvailable > 0)).toBe(
      true
    );

    // Idempotent seed re-run does not duplicate users or events
    await seedDatabase(appCtx);
    const adminList = await request(appCtx.app)
      .get('/api/events/admin/all')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.events.length).toBeGreaterThanOrEqual(13);

    // Seed includes both In India and Outside India upcoming events
    const indiaRes = await request(appCtx.app)
      .get('/api/events/search?region=india')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(indiaRes.status).toBe(200);
    expect(indiaRes.body.events.length).toBeGreaterThanOrEqual(5);
    expect(indiaRes.body.events.every((e: { region: string }) => e.region === 'india')).toBe(true);

    const outsideRes = await request(appCtx.app)
      .get('/api/events/search?region=outside_india')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(outsideRes.status).toBe(200);
    expect(outsideRes.body.events.length).toBeGreaterThanOrEqual(7);
    expect(
      outsideRes.body.events.every((e: { region: string }) => e.region === 'outside_india')
    ).toBe(true);
  });

  it('ensureSeedPacks backfills Indian events into an existing non-empty DB without resurrecting deleted events', async () => {
    // Simulate an existing DB created before Indian events existed
    appCtx.userRepository.create({
      name: 'Existing User',
      email: 'existing@eventhub.local',
      passwordHash: await appCtx.passwordHasher.hash('Password123'),
      role: 'admin'
    });
    appCtx.eventRepository.create({
      eventCode: 'LEGACY-US-01',
      name: 'Legacy US Event',
      venue: 'Seattle, USA',
      category: 'conference',
      region: 'outside_india',
      dateTime: '2026-12-25T10:00:00.000Z',
      ticketPriceCents: 5000,
      seatsAvailable: 40,
      description: 'Existing international event'
    });

    await ensureSeedPacks(appCtx, new Date('2026-12-13T12:00:00.000Z'));

    const indiaEvents = appCtx.eventRepository.search(
      { region: 'india' },
      '2026-12-13T12:00:00.000Z'
    );
    expect(indiaEvents.length).toBeGreaterThanOrEqual(7);

    // Deleting one seeded Indian event must not resurrect on subsequent restarts
    const firstIndiaId = indiaEvents[0]!.id;
    const deletedCode = indiaEvents[0]!.eventCode;
    appCtx.eventRepository.deleteById(firstIndiaId);

    await ensureSeedPacks(appCtx, new Date('2026-12-13T12:00:00.000Z'));
    expect(appCtx.eventRepository.findByCode(deletedCode)).toBeNull();
  });

  it('serves built frontend SPA when frontendDistPath is provided while keeping /api/* 404 JSON', async () => {
    const distDir = path.join(tempDir, 'frontend-dist');
    fs.mkdirSync(distDir, { recursive: true });
    fs.writeFileSync(path.join(distDir, 'index.html'), '<!doctype html><html><body>EventHub SPA</body></html>');

    const prodApp = createApp({
      databasePath: path.join(tempDir, 'prod.db'),
      jwtSecret: 'prod-secret',
      frontendDistPath: distDir
    });

    try {
      const homeRes = await request(prodApp.app).get('/');
      expect(homeRes.status).toBe(200);
      expect(homeRes.text).toContain('EventHub SPA');

      const spaRouteRes = await request(prodApp.app).get('/my-bookings');
      expect(spaRouteRes.status).toBe(200);
      expect(spaRouteRes.text).toContain('EventHub SPA');

      const apiNotFound = await request(prodApp.app).get('/api/non-existent');
      expect(apiNotFound.status).toBe(404);
      expect(apiNotFound.body.code).toBe('ROUTE_NOT_FOUND');
    } finally {
      prodApp.db.close();
    }
  });
});
