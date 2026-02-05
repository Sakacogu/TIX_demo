import request from "supertest";
import { randomUUID } from "crypto";
import { createApp } from "../src/app.js";
import { databasePool } from "../src/db/pool.js";

export const app = createApp();

export async function getSeedToken(): Promise<string> {
  const loginResponse = await request(app).post("/auth/login").send({
    email: "seed@example.com",
    password: "Password123!"
  });

  return loginResponse.body.token;
}

export async function fetchUpcomingEventId(): Promise<string> {
  const response = await request(app).get("/events");
  const events = response.body.events as Array<{ id: string }>;
  if (!events || events.length === 0) {
    throw new Error("No events in seed data. Did the DB seed run?");
  }
  return events[0].id;
}

export async function fetchTicketTypesForEvent(eventId: string): Promise<Array<{ id: string; remainingQuantity: number }>> {
  const response = await request(app).get(`/events/${eventId}`);
  const ticketTypes = response.body.event.ticketTypes as Array<{ id: string; remainingQuantity: number }>;
  return ticketTypes;
}

export async function createEventWithTicketType(options: { startsAt: Date; remainingQuantity?: number }) {
  const venueResult = await databasePool.query<{ id: number }>("SELECT id FROM venues ORDER BY id ASC LIMIT 1");
  const categoryResult = await databasePool.query<{ id: number }>("SELECT id FROM categories ORDER BY id ASC LIMIT 1");
  const venueId = venueResult.rows[0]?.id;
  const categoryId = categoryResult.rows[0]?.id;
  if (!venueId || !categoryId) {
    throw new Error("Seed data missing venues or categories.");
  }

  const eventTitle = `Test Event ${randomUUID()}`;
  const eventResult = await databasePool.query<{ id: string }>(
    `
      INSERT INTO events (title, description, starts_at, venue_id, category_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `,
    [eventTitle, "Test event for edge cases.", options.startsAt.toISOString(), venueId, categoryId]
  );
  const eventId = eventResult.rows[0].id;

  const remainingQuantity = options.remainingQuantity ?? 10;
  const ticketResult = await databasePool.query<{ id: string }>(
    `
      INSERT INTO ticket_types (event_id, name, price_cents, total_quantity, remaining_quantity)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `,
    [eventId, "Test Ticket", 1000, remainingQuantity, remainingQuantity]
  );

  return { eventId, ticketTypeId: ticketResult.rows[0].id };
}
