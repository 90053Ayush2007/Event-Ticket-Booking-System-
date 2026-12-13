import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp, type AppInstance } from '../../src/app.js';

describe('API: Authentication (/api/auth)', () => {
  let tempDir: string;
  let appCtx: AppInstance;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eventhub-auth-'));
    appCtx = createApp({
      databasePath: path.join(tempDir, 'test.db'),
      jwtSecret: 'test-jwt-secret-key-for-vitest'
    });
  });

  afterEach(() => {
    appCtx.db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('POST /api/auth/register creates a new user and returns JWT token', async () => {
    const res = await request(appCtx.app)
      .post('/api/auth/register')
      .send({
        name: 'Ayush Singh',
        email: 'ayush@example.com',
        password: 'StrongPassword123!'
      });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      name: 'Ayush Singh',
      email: 'ayush@example.com',
      role: 'user'
    });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('POST /api/auth/register rejects duplicate emails with 409', async () => {
    await request(appCtx.app).post('/api/auth/register').send({
      name: 'First',
      email: 'dup@example.com',
      password: 'Password123'
    });

    const dup = await request(appCtx.app).post('/api/auth/register').send({
      name: 'Second',
      email: 'DUP@example.com',
      password: 'Password123'
    });

    expect(dup.status).toBe(409);
    expect(dup.body.error).toBeDefined();
  });

  it('POST /api/auth/login authenticates valid user and rejects invalid credentials', async () => {
    await request(appCtx.app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123'
    });

    const okRes = await request(appCtx.app).post('/api/auth/login').send({
      email: 'jane@example.com',
      password: 'Password123'
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toEqual(expect.any(String));

    const badRes = await request(appCtx.app).post('/api/auth/login').send({
      email: 'jane@example.com',
      password: 'WrongPassword'
    });
    expect(badRes.status).toBe(401);
  });

  it('GET /api/auth/me returns user profile with valid Bearer token and 401 without token', async () => {
    const unauth = await request(appCtx.app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const reg = await request(appCtx.app).post('/api/auth/register').send({
      name: 'Profile User',
      email: 'profile@example.com',
      password: 'Password123'
    });

    const me = await request(appCtx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);

    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('profile@example.com');
  });
});
