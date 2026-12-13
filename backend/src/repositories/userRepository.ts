import crypto from 'node:crypto';
import type Database from 'better-sqlite3';
import { ConflictError } from '../domain/errors.js';
import type { User, UserRole } from '../domain/types.js';
import type { CreateUserParams, IUserRepository } from './interfaces.js';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapUserRow(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at
  };
}

export class SqliteUserRepository implements IUserRepository {
  constructor(private readonly db: Database.Database) {}

  create(params: CreateUserParams): User {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const normalizedEmail = params.email.trim().toLowerCase();

    try {
      this.db
        .prepare(
          `INSERT INTO users (id, name, email, password_hash, role, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(id, params.name.trim(), normalizedEmail, params.passwordHash, params.role, createdAt);
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes('UNIQUE constraint failed')) {
        throw new ConflictError('An account with this email already exists');
      }
      throw err;
    }

    return {
      id,
      name: params.name.trim(),
      email: normalizedEmail,
      passwordHash: params.passwordHash,
      role: params.role,
      createdAt
    };
  }

  findByEmail(email: string): User | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE LIMIT 1')
      .get(email.trim()) as UserRow | undefined;

    return row ? mapUserRow(row) : null;
  }

  findById(id: string): User | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
      .get(id) as UserRow | undefined;

    return row ? mapUserRow(row) : null;
  }

  countUsers(): number {
    const row = this.db.prepare('SELECT COUNT(*) as total FROM users').get() as { total: number };
    return row.total;
  }
}
