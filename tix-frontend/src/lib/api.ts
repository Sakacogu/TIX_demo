import { env } from "./env";
import type { ApiErrorShape } from "./types";
import { getToken } from "./storage";

export class ApiError extends Error {
  public status: number;
  public code: string;
  public details?: unknown;

  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

function buildUrl(path: string, query?: Record<string, string | number | boolean | undefined | null>) {
  const url = new URL(path, env.apiUrl);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function request<T>(method: HttpMethod, path: string, body?: unknown, query?: Record<string, any>): Promise<T> {
  const token = getToken();
  const response = await fetch(buildUrl(path, query), {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  const parsed = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const apiError = (parsed as ApiErrorShape | null)?.error;
    throw new ApiError(
      apiError?.message ?? `Request failed: ${response.status}`,
      response.status,
      apiError?.code ?? "UNKNOWN_ERROR",
      apiError?.details,
    );
  }

  return parsed as T;
}

export const api = {
  health: () => request<{ ok: boolean }>("GET", "/health"),
  listCategories: () => request<any>("GET", "/categories"),
  listEvents: (params: {
    categoryId?: string;
    city?: string;
    venueId?: string;
    fromDate?: string;
    toDate?: string;
    sortBy?: string;
  }) => request<any>("GET", "/events", undefined, params),
  getEvent: (eventId: string) => request<any>("GET", `/events/${eventId}`),
  listVenues: () => request<any>("GET", "/venues"),
  getVenue: (venueId: string) => request<any>("GET", `/venues/${venueId}`),

  register: (payload: { fullName: string; email: string; password: string }) => request<any>("POST", "/auth/register", payload),
  login: (payload: { email: string; password: string }) => request<{ token: string }>("POST", "/auth/login", payload),

  me: () => request<any>("GET", "/users/me"),
  updateMe: (payload: { fullName?: string; email?: string; password?: string }) => request<any>("PATCH", "/users/me", payload),
  deleteMe: () => request<any>("DELETE", "/users/me"),

  listBookings: () => request<any>("GET", "/bookings"),
  createBooking: (payload: { eventId: string; items: Array<{ ticketTypeId: string; quantity: number }>; paymentToken?: string }) =>
    request<any>("POST", "/bookings", payload),
  cancelBooking: (bookingId: string) => request<any>("POST", `/bookings/${bookingId}/cancel`),
};
