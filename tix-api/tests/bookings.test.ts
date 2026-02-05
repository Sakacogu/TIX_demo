import request from "supertest";
import { describe, it, expect } from "vitest";
import { app, createEventWithTicketType, fetchTicketTypesForEvent, fetchUpcomingEventId, getSeedToken } from "./helpers.js";

describe("UC6/UC7/UC8 - Bookings", () => {
  it("requires auth for booking history (401 without token)", async () => {
    const response = await request(app).get("/bookings");
    expect(response.status).toBe(401);
  });

  it("rejects invalid token for booking history (401)", async () => {
    const response = await request(app).get("/bookings").set("Authorization", "Bearer not-a-real-token");
    expect(response.status).toBe(401);
  });

  it("creates a booking (happy path) and decreases remaining tickets", async () => {
    const token = await getSeedToken();
    const eventId = await fetchUpcomingEventId();
    const ticketTypes = await fetchTicketTypesForEvent(eventId);

    const selectedTicketType = ticketTypes[0];
    const beforeRemaining = selectedTicketType.remainingQuantity;

    const bookingResponse = await request(app)
      .post("/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId,
        paymentToken: "ok",
        items: [{ ticketTypeId: selectedTicketType.id, quantity: 2 }]
      });

    expect(bookingResponse.status).toBe(201);
    expect(bookingResponse.body.booking.eventId).toBe(eventId);

    const afterTicketTypes = await fetchTicketTypesForEvent(eventId);
    const afterRemaining = afterTicketTypes.find((t) => t.id === selectedTicketType.id)!.remainingQuantity;

    expect(afterRemaining).toBe(beforeRemaining - 2);
  });

  it("rejects booking when not enough tickets are available (400)", async () => {
    const token = await getSeedToken();
    const eventId = await fetchUpcomingEventId();
    const ticketTypes = await fetchTicketTypesForEvent(eventId);

    const selectedTicketType = ticketTypes[0];

    const response = await request(app)
      .post("/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId,
        paymentToken: "ok",
        items: [{ ticketTypeId: selectedTicketType.id, quantity: selectedTicketType.remainingQuantity + 1 }]
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("BUSINESS_RULE_VIOLATION");
  });

  it("rejects booking for a past event (400)", async () => {
    const token = await getSeedToken();
    const { eventId, ticketTypeId } = await createEventWithTicketType({
      startsAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
    });

    const response = await request(app)
      .post("/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId,
        paymentToken: "ok",
        items: [{ ticketTypeId, quantity: 1 }]
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("BUSINESS_RULE_VIOLATION");
  });

  it("rejects duplicate ticket type items (400)", async () => {
    const token = await getSeedToken();
    const eventId = await fetchUpcomingEventId();
    const ticketTypes = await fetchTicketTypesForEvent(eventId);
    const selectedTicketType = ticketTypes[0];

    const response = await request(app)
      .post("/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId,
        paymentToken: "ok",
        items: [
          { ticketTypeId: selectedTicketType.id, quantity: 1 },
          { ticketTypeId: selectedTicketType.id, quantity: 1 }
        ]
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects booking if payment fails (402) and does not reserve tickets", async () => {
    const token = await getSeedToken();
    const eventId = await fetchUpcomingEventId();
    const ticketTypes = await fetchTicketTypesForEvent(eventId);
    const selectedTicketType = ticketTypes[0];

    const beforeRemaining = selectedTicketType.remainingQuantity;

    const response = await request(app)
      .post("/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId,
        paymentToken: "fail",
        items: [{ ticketTypeId: selectedTicketType.id, quantity: 1 }]
      });

    expect(response.status).toBe(402);
    expect(response.body.error.code).toBe("PAYMENT_FAILED");

    const afterTicketTypes = await fetchTicketTypesForEvent(eventId);
    const afterRemaining = afterTicketTypes.find((t) => t.id === selectedTicketType.id)!.remainingQuantity;

    expect(afterRemaining).toBe(beforeRemaining);
  });

  it("shows booking history for authenticated user (UC7)", async () => {
    const token = await getSeedToken();
    const response = await request(app).get("/bookings").set("Authorization", `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.bookings)).toBe(true);
  });

  it("cancels a booking (happy path) and returns tickets", async () => {
    const token = await getSeedToken();
    const eventId = await fetchUpcomingEventId();
    const ticketTypes = await fetchTicketTypesForEvent(eventId);
    const selectedTicketType = ticketTypes[0];

    const createResponse = await request(app)
      .post("/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId,
        paymentToken: "ok",
        items: [{ ticketTypeId: selectedTicketType.id, quantity: 1 }]
      });

    expect(createResponse.status).toBe(201);
    const bookingId = createResponse.body.booking.id;

    const beforeCancelTicketTypes = await fetchTicketTypesForEvent(eventId);
    const beforeRemaining = beforeCancelTicketTypes.find((t) => t.id === selectedTicketType.id)!.remainingQuantity;

    const cancelResponse = await request(app)
      .post(`/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(cancelResponse.status).toBe(200);
    expect(cancelResponse.body.status).toBe("CANCELLED");

    const afterCancelTicketTypes = await fetchTicketTypesForEvent(eventId);
    const afterRemaining = afterCancelTicketTypes.find((t) => t.id === selectedTicketType.id)!.remainingQuantity;

    expect(afterRemaining).toBe(beforeRemaining + 1);
  });

  it("rejects cancellation within 24 hours of the event (400)", async () => {
    const token = await getSeedToken();
    const { eventId, ticketTypeId } = await createEventWithTicketType({
      startsAt: new Date(Date.now() + 2 * 60 * 60 * 1000)
    });

    const createResponse = await request(app)
      .post("/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId,
        paymentToken: "ok",
        items: [{ ticketTypeId, quantity: 1 }]
      });

    expect(createResponse.status).toBe(201);
    const bookingId = createResponse.body.booking.id;

    const cancelResponse = await request(app)
      .post(`/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(cancelResponse.status).toBe(400);
    expect(cancelResponse.body.error.code).toBe("BUSINESS_RULE_VIOLATION");
  });

  it("prevents cancelling someone else's booking (403)", async () => {
    const seedToken = await getSeedToken();
    const eventId = await fetchUpcomingEventId();
    const ticketTypes = await fetchTicketTypesForEvent(eventId);
    const selectedTicketType = ticketTypes[0];

    const bookingResponse = await request(app)
      .post("/bookings")
      .set("Authorization", `Bearer ${seedToken}`)
      .send({
        eventId,
        paymentToken: "ok",
        items: [{ ticketTypeId: selectedTicketType.id, quantity: 1 }]
      });
    const bookingId = bookingResponse.body.booking.id;

    await request(app).post("/auth/register").send({
      fullName: "Another User",
      email: "another@example.com",
      password: "Password123!"
    });
    const otherLogin = await request(app).post("/auth/login").send({
      email: "another@example.com",
      password: "Password123!"
    });
    const otherToken = otherLogin.body.token;

    const cancelResponse = await request(app)
      .post(`/bookings/${bookingId}/cancel`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect(cancelResponse.status).toBe(403);
    expect(cancelResponse.body.error.code).toBe("FORBIDDEN");
  });

  it("returns 400 for invalid bookingId format", async () => {
    const token = await getSeedToken();
    const response = await request(app)
      .post("/bookings/not-a-uuid/cancel")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
