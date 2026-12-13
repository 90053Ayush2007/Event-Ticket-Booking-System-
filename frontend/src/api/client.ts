import type {
  AuthResponse,
  BookingItem,
  CreateEventPayload,
  EventItem,
  EventSearchParams,
  User
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data?.error === 'string' ? data.error : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export const apiClient = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return requestJson<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return requestJson<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  getMe(token: string): Promise<{ user: User }> {
    return requestJson<{ user: User }>('/api/auth/me', {}, token);
  },

  listUpcomingEvents(token: string): Promise<{ events: EventItem[] }> {
    return requestJson<{ events: EventItem[] }>('/api/events', {}, token);
  },

  listAllAdminEvents(token: string): Promise<{ events: EventItem[] }> {
    return requestJson<{ events: EventItem[] }>('/api/events/admin/all', {}, token);
  },

  searchEvents(token: string, params: EventSearchParams): Promise<{ events: EventItem[] }> {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.name) qs.set('name', params.name);
    if (params.venue) qs.set('venue', params.venue);
    if (params.category && params.category !== 'all') qs.set('category', params.category);
    if (params.region && params.region !== 'all') qs.set('region', params.region);
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    if (params.minPrice) qs.set('minPrice', params.minPrice);
    if (params.maxPrice) qs.set('maxPrice', params.maxPrice);
    if (params.availableOnly) qs.set('availableOnly', 'true');
    if (params.sort) qs.set('sort', params.sort);

    const query = qs.toString();
    return requestJson<{ events: EventItem[] }>(
      query ? `/api/events/search?${query}` : '/api/events',
      {},
      token
    );
  },

  createEvent(token: string, payload: CreateEventPayload): Promise<{ event: EventItem }> {
    return requestJson<{ event: EventItem }>(
      '/api/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateEvent(
    token: string,
    id: string,
    payload: Partial<CreateEventPayload>
  ): Promise<{ event: EventItem }> {
    return requestJson<{ event: EventItem }>(
      `/api/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteEvent(token: string, id: string): Promise<{ message: string; id: string }> {
    return requestJson<{ message: string; id: string }>(
      `/api/events/${id}`,
      { method: 'DELETE' },
      token
    );
  },

  addSeats(token: string, id: string, seats: number): Promise<{ event: EventItem }> {
    return requestJson<{ event: EventItem }>(
      `/api/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  bookTickets(
    token: string,
    eventId: string,
    tickets: number
  ): Promise<{ booking: BookingItem; event: EventItem }> {
    return requestJson<{ booking: BookingItem; event: EventItem }>(
      `/api/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  },

  getMyBookings(token: string): Promise<{ bookings: BookingItem[] }> {
    return requestJson<{ bookings: BookingItem[] }>('/api/bookings/me', {}, token);
  },

  cancelBooking(
    token: string,
    bookingId: string
  ): Promise<{ booking: BookingItem; event: EventItem | null }> {
    return requestJson<{ booking: BookingItem; event: EventItem | null }>(
      `/api/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  }
};
