import { ForbiddenError, UnauthorizedError, ValidationError } from '../domain/errors.js';
import type { PublicUser, User, UserRole } from '../domain/types.js';
import type { IUserRepository } from '../repositories/interfaces.js';
import type { PasswordHasher, TokenProvider } from './security.js';

export interface RegisterInput {
  name?: unknown;
  username?: unknown;
  email?: unknown;
  password?: unknown;
  role?: unknown;
  adminInviteCode?: unknown;
}

export interface LoginInput {
  email?: unknown;
  password?: unknown;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt
  };
}

export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenProvider: TokenProvider,
    private readonly adminInviteCode = ''
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const rawName = input.name ?? input.username;
    if (typeof rawName !== 'string' || rawName.trim().length < 2) {
      throw new ValidationError('name is required and must be at least 2 characters');
    }

    if (typeof input.email !== 'string' || !EMAIL_PATTERN.test(input.email.trim())) {
      throw new ValidationError('A valid email address is required');
    }

    if (typeof input.password !== 'string' || input.password.length < 6) {
      throw new ValidationError('password must be at least 6 characters long');
    }

    const role = this.resolveRole(input.role, input.adminInviteCode);
    const passwordHash = await this.passwordHasher.hash(input.password);

    const user = this.userRepository.create({
      name: rawName.trim(),
      email: input.email.trim().toLowerCase(),
      passwordHash,
      role
    });

    const token = this.issueToken(user);
    return { token, user: toPublicUser(user) };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    if (typeof input.email !== 'string' || typeof input.password !== 'string') {
      throw new ValidationError('email and password are required');
    }

    const normalizedEmail = input.email.trim().toLowerCase();
    const user = this.userRepository.findByEmail(normalizedEmail);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const matches = await this.passwordHasher.verify(input.password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = this.issueToken(user);
    return { token, user: toPublicUser(user) };
  }

  getProfile(userId: string): PublicUser {
    const user = this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedError('User account no longer exists');
    }
    return toPublicUser(user);
  }

  private resolveRole(requestedRole: unknown, inviteCode: unknown): UserRole {
    if (requestedRole === undefined || requestedRole === null || requestedRole === 'user') {
      return 'user';
    }

    if (requestedRole === 'admin') {
      const hasValidInvite =
        this.adminInviteCode.length > 0 &&
        typeof inviteCode === 'string' &&
        inviteCode === this.adminInviteCode;

      if (!hasValidInvite) {
        throw new ForbiddenError('Cannot self-register as admin without a valid invite code');
      }
      return 'admin';
    }

    throw new ValidationError("role must be either 'user' or 'admin'");
  }

  private issueToken(user: User): string {
    return this.tokenProvider.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    });
  }
}
