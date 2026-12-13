export type UserRole = 'user' | 'admin';
export type EventRegion = 'india' | 'outside_india';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface EventItem {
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

export interface BookingItem {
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

export interface EventSearchParams {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  region?: 'all' | EventRegion;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  availableOnly?: boolean;
  sort?: 'date_asc' | 'date_desc' | 'price_asc' | 'price_desc' | 'seats_desc';
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  region?: EventRegion;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description?: string;
}
