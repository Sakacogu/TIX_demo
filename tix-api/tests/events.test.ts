import request from "supertest";
import { describe, it, expect } from "vitest";
import { app, getSeedToken } from "./helpers.js";
import { databasePool } from "../src/db/pool.js";

describe("UC1/UC2 - Events", () => {
  it("lists upcoming events (happy path)", async () => {
    const response = await request(app).get("/events");
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.events)).toBe(true);
    expect(response.body.events.length).toBeGreaterThan(0);
  });

  it("returns empty list with message when no events match filters", async () => {
    const response = await request(app).get("/events").query({ city: "NonExistingCity" });
    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([]);
    expect(response.body.meta.message).toBe("No events found");
  });

  it("supports sorting by popularity", async () => {
    const response = await request(app).get("/events").query({ sortBy: "popularity", sortOrder: "desc" });
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.events)).toBe(true);
  });

  it("returns 404 for unknown event", async () => {
    const response = await request(app).get("/events/00000000-0000-0000-0000-000000000000");
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 400 for invalid eventId format", async () => {
    const response = await request(app).get("/events/not-a-uuid");
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects invalid date range filters (fromDate after toDate)", async () => {
    const response = await request(app).get("/events").query({
      fromDate: "2026-12-31T10:00:00.000Z",
      toDate: "2026-01-01T10:00:00.000Z"
    });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns event details including ticket types", async () => {
    const listResponse = await request(app).get("/events");
    const eventId = listResponse.body.events[0].id;

    const response = await request(app).get(`/events/${eventId}`);
    expect(response.status).toBe(200);
    expect(response.body.event.id).toBe(eventId);
    expect(Array.isArray(response.body.event.ticketTypes)).toBe(true);
  });

  it("rejects event creation without auth (401)", async () => {
    const response = await request(app).post("/events").send({
      title: "Unauthorized Event",
      description: "Should not be created.",
      startsAt: new Date().toISOString(),
      venueId: 1,
      categoryId: 1
    });
    expect(response.status).toBe(401);
  });

  it("rejects event creation with invalid token (401)", async () => {
    const response = await request(app)
      .post("/events")
      .set("Authorization", "Bearer not-a-real-token")
      .send({
        title: "Unauthorized Event",
        description: "Should not be created.",
        startsAt: new Date().toISOString(),
        venueId: 1,
        categoryId: 1
      });
    expect(response.status).toBe(401);
  });

  it("rejects event creation with invalid body (400)", async () => {
    const token = await getSeedToken();
    const response = await request(app)
      .post("/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "A",
        description: "short",
        startsAt: "not-a-date",
        venueId: -1,
        categoryId: -1
      });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("creates, updates, and deletes an event (CRUD happy path)", async () => {
    const token = await getSeedToken();
    const venueResult = await databasePool.query<{ id: number }>("SELECT id FROM venues ORDER BY id ASC LIMIT 1");
    const categoryResult = await databasePool.query<{ id: number }>("SELECT id FROM categories ORDER BY id ASC LIMIT 1");
    const venueId = venueResult.rows[0].id;
    const categoryId = categoryResult.rows[0].id;

    const createResponse = await request(app)
      .post("/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "CRUD Event",
        description: "A test event for CRUD checks.",
        startsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        venueId,
        categoryId
      });
    expect(createResponse.status).toBe(201);
    const eventId = createResponse.body.event.id;

    const updateResponse = await request(app)
      .patch(`/events/${eventId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "CRUD Event Updated" });
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.event.title).toBe("CRUD Event Updated");

    const deleteResponse = await request(app)
      .delete(`/events/${eventId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.deletedEventId).toBe(eventId);
  });

  it("rejects deleting event that is in use (409)", async () => {
    const token = await getSeedToken();
    const listResponse = await request(app).get("/events");
    const eventId = listResponse.body.events[0].id;

    const eventDetails = await request(app).get(`/events/${eventId}`);
    const ticketTypeId = eventDetails.body.event.ticketTypes[0].id;

    await request(app)
      .post("/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId,
        paymentToken: "ok",
        items: [{ ticketTypeId, quantity: 1 }]
      });

    const response = await request(app)
      .delete(`/events/${eventId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
  });
});
