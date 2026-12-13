import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp, type AppInstance } from '../../src/app.js';

describe('API: Concurrency & Overselling Prevention', () => {
  let tempDir: string;
  let appCtx: AppInstance;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eventhub-concurrency-'));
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

  it('never oversells seats when 10 concurrent requests race for 4 remaining tickets', async () => {
    const adminReg = await request(appCtx.app).post('/api/auth/register').send({
      name: 'Admin',
      email: 'admin@race.test',
      password: 'Password123',
      role: 'admin',
      adminInviteCode: 'ADMIN_SECRET'
    });
    const adminToken = adminReg.body.token;

    const eventRes = await request(appCtx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SCARCE-4',
        name: 'Limited VIP Showcase',
        venue: 'Secret Lounge',
        category: 'concert',
        dateTime: '2026-12-28T21:00:00.000Z',
        ticketPrice: 100,
        seatsAvailable: 4
      });
    const eventId = eventRes.body.event.id;

    const userTokens: string[] = [];
    for (let i = 0; i < 10; i++) {
      const reg = await request(appCtx.app).post('/api/auth/register').send({
        name: `Racer ${i}`,
        email: `racer${i}@race.test`,
        password: 'Password123'
      });
      userTokens.push(reg.body.token);
    }

    const responses = await Promise.all(
      userTokens.map((token) =>
        request(appCtx.app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: 1 })
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(4);
    expect(conflicts).toHaveLength(6);

    const finalEvent = await request(appCtx.app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(finalEvent.body.event.seatsAvailable).toBe(0);
  });
});
