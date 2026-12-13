export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export type EventRegion = 'india' | 'outside_india';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  region: EventRegion;
  dateTime: string;
  ticketPriceCents: number;
  seatsAvailable: number;
  totalSeats: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicEvent {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  region: EventRegion;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  totalSeats: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingRecord {
  id: string;
  bookingReference: string;
  userId: string;
  eventId: string | null;
  eventCode: string;
  eventName: string;
  eventVenue: string;
  eventCategory: string;
  eventDateTime: string;
  tickets: number;
  unitPriceCents: number;
  totalPriceCents: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
}

export interface PublicBooking {
  id: string;
  bookingReference: string;
  userId: string;
  eventId: string | null;
  eventCode: string;
  eventName: string;
  eventVenue: string;
  eventCategory: string;
  eventDateTime: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
  canCancel: boolean;
}

export interface EventSearchFilters {
  query?: string;
  name?: string;
  venue?: string;
  category?: string;
  region?: EventRegion;
  startDate?: string;
  endDate?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  availableOnly?: boolean;
  includePast?: boolean;
  sort?: 'date_asc' | 'date_desc' | 'price_asc' | 'price_desc' | 'seats_desc';
}
