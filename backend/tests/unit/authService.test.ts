import { describe, it, expect, vi } from 'vitest';
import { AuthService } from '../../src/services/authService.js';
import { ConflictError, ForbiddenError, UnauthorizedError, ValidationError } from '../../src/domain/errors.js';
import type { IUserRepository } from '../../src/repositories/interfaces.js';
import type { PasswordHasher, TokenProvider } from '../../src/services/security.js';
import type { User } from '../../src/domain/types.js';

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    name: 'Alice',
    email: 'alice@example.com',
    passwordHash: 'hashed-pw',
    role: 'user',
    createdAt: '2026-12-13T10:00:00.000Z',
    ...overrides
  };
}

describe('Unit: AuthService', () => {
  const createDeps = () => {
    const users: User[] = [];
    const userRepo: IUserRepository = {
      create: vi.fn((params) => {
        if (users.some((u) => u.email.toLowerCase() === params.email.toLowerCase())) {
          throw new ConflictError('An account with this email already exists');
        }
        const created = makeUser({
          id: `user-${users.length + 1}`,
          name: params.name,
          email: params.email.toLowerCase(),
          passwordHash: params.passwordHash,
          role: params.role
        });
        users.push(created);
        return created;
      }),
      findByEmail: vi.fn((email) => users.find((u) => u.email === email.toLowerCase()) ?? null),
      findById: vi.fn((id) => users.find((u) => u.id === id) ?? null),
      countUsers: vi.fn(() => users.length)
    };

    const hasher: PasswordHasher = {
      hash: vi.fn(async (plain) => `hashed:${plain}`),
      verify: vi.fn(async (plain, hashed) => hashed === `hashed:${plain}`)
    };

    const tokenProvider: TokenProvider = {
      sign: vi.fn((payload) => `jwt:${payload.sub}:${payload.role}`),
      verify: vi.fn((token) => {
        const parts = token.split(':');
        return { sub: parts[1] ?? '', email: 'alice@example.com', role: (parts[2] as 'user' | 'admin') ?? 'user', name: 'Alice' };
      })
    };

    return {
      userRepo,
      hasher,
      tokenProvider,
      service: new AuthService(userRepo, hasher, tokenProvider, 'TOP_SECRET_ADMIN')
    };
  };

  it('registers a standard user, hashes password, and strips passwordHash from response', async () => {
    const { service, hasher } = createDeps();
    const result = await service.register({
      name: '  Alice Dev  ',
      email: 'Alice@Example.com',
      password: 'Password123'
    });

    expect(hasher.hash).toHaveBeenCalledWith('Password123');
    expect(result.token).toBe('jwt:user-1:user');
    expect(result.user).toEqual({
      id: 'user-1',
      name: 'Alice Dev',
      email: 'alice@example.com',
      role: 'user',
      createdAt: expect.any(String)
    });
    expect('passwordHash' in result.user).toBe(false);
  });

  it('prevents privilege escalation when registering with admin role without valid invite code', async () => {
    const { service } = createDeps();
    await expect(
      service.register({
        name: 'Mallory',
        email: 'mallory@example.com',
        password: 'Password123',
        role: 'admin'
      })
    ).rejects.toThrow(ForbiddenError);
  });

  it('rejects invalid email or short password', async () => {
    const { service } = createDeps();
    await expect(
      service.register({ name: 'Bob', email: 'not-an-email', password: 'Password123' })
    ).rejects.toThrow(ValidationError);
    await expect(
      service.register({ name: 'Bob', email: 'bob@example.com', password: '123' })
    ).rejects.toThrow(ValidationError);
  });

  it('logs in with valid credentials and rejects wrong password', async () => {
    const { service } = createDeps();
    await service.register({ name: 'Bob', email: 'bob@example.com', password: 'Password123' });

    const loggedIn = await service.login({ email: 'BOB@example.com', password: 'Password123' });
    expect(loggedIn.token).toBe('jwt:user-1:user');
    expect(loggedIn.user.email).toBe('bob@example.com');

    await expect(
      service.login({ email: 'bob@example.com', password: 'WrongPassword' })
    ).rejects.toThrow(UnauthorizedError);
  });
});
