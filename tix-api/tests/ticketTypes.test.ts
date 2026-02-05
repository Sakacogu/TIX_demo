import request from "supertest";
import { describe, it, expect } from "vitest";
import { app, fetchUpcomingEventId, getSeedToken } from "./helpers.js";

describe("Ticket types CRUD", () => {
  it("rejects ticket type creation without auth (401)", async () => {
    const response = await request(app).post("/ticket-types").send({
      eventId: "00000000-0000-0000-0000-000000000000",
      name: "General",
      priceCents: 1000,
      totalQuantity: 10
    });
    expect(response.status).toBe(401);
  });

  it("rejects ticket type creation with invalid token (401)", async () => {
    const response = await request(app)
      .post("/ticket-types")
      .set("Authorization", "Bearer not-a-real-token")
      .send({
        eventId: "00000000-0000-0000-0000-000000000000",
        name: "General",
        priceCents: 1000,
        totalQuantity: 10
      });
    expect(response.status).toBe(401);
  });

  it("rejects ticket type creation with invalid body (400)", async () => {
    const token = await getSeedToken();
    const response = await request(app)
      .post("/ticket-types")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId: "not-a-uuid",
        name: "A",
        priceCents: -10,
        totalQuantity: -1
      });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("creates, updates, reads, and deletes a ticket type", async () => {
    const token = await getSeedToken();
    const eventId = await fetchUpcomingEventId();

    const createResponse = await request(app)
      .post("/ticket-types")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId,
        name: "Early Bird",
        priceCents: 5000,
        totalQuantity: 25
      });
    expect(createResponse.status).toBe(201);
    const ticketTypeId = createResponse.body.ticketType.id;

    const updateResponse = await request(app)
      .patch(`/ticket-types/${ticketTypeId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ priceCents: 6000 });
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.ticketType.priceCents).toBe(6000);

    const getResponse = await request(app).get(`/ticket-types/${ticketTypeId}`);
    expect(getResponse.status).toBe(200);
    expect(getResponse.body.ticketType.id).toBe(ticketTypeId);

    const deleteResponse = await request(app)
      .delete(`/ticket-types/${ticketTypeId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.deletedTicketTypeId).toBe(ticketTypeId);
  });

  it("rejects deleting ticket type that is in use (409)", async () => {
    const token = await getSeedToken();
    const eventId = await fetchUpcomingEventId();

    const createResponse = await request(app)
      .post("/ticket-types")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId,
        name: "Cancelable",
        priceCents: 3000,
        totalQuantity: 5
      });
    const ticketTypeId = createResponse.body.ticketType.id;

    await request(app)
      .post("/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventId,
        paymentToken: "ok",
        items: [{ ticketTypeId, quantity: 1 }]
      });

    const deleteResponse = await request(app)
      .delete(`/ticket-types/${ticketTypeId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(deleteResponse.status).toBe(409);
    expect(deleteResponse.body.error.code).toBe("CONFLICT");
  });
});
