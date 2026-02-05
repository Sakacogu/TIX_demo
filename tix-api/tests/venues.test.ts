import request from "supertest";
import { describe, it, expect } from "vitest";
import { app, getSeedToken } from "./helpers.js";

describe("UC3 - Venues", () => {
  it("lists venues", async () => {
    const response = await request(app).get("/venues");
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.venues)).toBe(true);
    expect(response.body.venues.length).toBeGreaterThan(0);
  });

  it("gets venue details including upcoming events", async () => {
    const venuesResponse = await request(app).get("/venues");
    const venueId = venuesResponse.body.venues[0].id;

    const response = await request(app).get(`/venues/${venueId}`);
    expect(response.status).toBe(200);
    expect(response.body.venue.id).toBe(venueId);
    expect(Array.isArray(response.body.upcomingEvents)).toBe(true);
  });

  it("returns 404 for unknown venue", async () => {
    const response = await request(app).get("/venues/999999");
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("rejects venue creation without auth (401)", async () => {
    const response = await request(app).post("/venues").send({
      name: "Unauthorized Venue",
      address: "Street 1",
      city: "Reykjavík",
      capacity: 100
    });
    expect(response.status).toBe(401);
  });

  it("rejects venue creation with invalid token (401)", async () => {
    const response = await request(app)
      .post("/venues")
      .set("Authorization", "Bearer not-a-real-token")
      .send({
        name: "Unauthorized Venue",
        address: "Street 1",
        city: "Reykjavík",
        capacity: 100
      });
    expect(response.status).toBe(401);
  });

  it("rejects venue creation with invalid body (400)", async () => {
    const token = await getSeedToken();
    const response = await request(app)
      .post("/venues")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "A",
        address: "St",
        city: "R",
        capacity: -1
      });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("creates, updates, and deletes a venue (CRUD happy path)", async () => {
    const token = await getSeedToken();

    const createResponse = await request(app)
      .post("/venues")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Test Venue",
        address: "Test Street 123",
        city: "Reykjavík",
        capacity: 500
      });
    expect(createResponse.status).toBe(201);
    const venueId = createResponse.body.venue.id;

    const updateResponse = await request(app)
      .patch(`/venues/${venueId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ capacity: 650 });
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.venue.capacity).toBe(650);

    const deleteResponse = await request(app)
      .delete(`/venues/${venueId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.deletedVenueId).toBe(venueId);
  });

  it("rejects deleting venue that is in use (409)", async () => {
    const token = await getSeedToken();
    const response = await request(app)
      .delete("/venues/1")
      .set("Authorization", `Bearer ${token}`);
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
  });
});
