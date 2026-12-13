import type {
  BookingRecord,
  EventRecord,
  EventSearchFilters,
  User,
  UserRole
} from '../domain/types.js';
import type { ValidatedCreateEvent, ValidatedUpdateEvent } from '../domain/eventRules.js';

export interface CreateUserParams {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface IUserRepository {
  create(params: CreateUserParams): User;
  findByEmail(email: string): User | null;
  findById(id: string): User | null;
  countUsers(): number;
}

export interface IEventRepository {
  create(params: ValidatedCreateEvent): EventRecord;
  findById(id: string): EventRecord | null;
  findByCode(eventCode: string): EventRecord | null;
  listUpcoming(nowIso: string): EventRecord[];
  listAll(): EventRecord[];
  search(filters: EventSearchFilters, nowIso: string): EventRecord[];
  update(id: string, updates: ValidatedUpdateEvent): EventRecord | null;
  addSeats(id: string, seatsToAdd: number): EventRecord | null;
  deleteById(id: string): boolean;
  countEvents(): number;
}

export interface BookTicketsParams {
  userId: string;
  eventId: string;
  tickets: number;
  nowIso: string;
}

export interface CancelBookingParams {
  bookingId: string;
  userId: string;
  nowIso: string;
}

export interface IBookingRepository {
  bookTicketsAtomically(params: BookTicketsParams): BookingRecord;
  cancelBookingAtomically(params: CancelBookingParams): BookingRecord;
  findById(id: string): BookingRecord | null;
  findByUserId(userId: string): BookingRecord[];
  countConfirmedBookings(): number;
}
