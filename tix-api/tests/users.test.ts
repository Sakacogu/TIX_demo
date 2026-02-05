import request from "supertest";
import { describe, it, expect } from "vitest";
import { app, getSeedToken } from "./helpers.js";

describe("UC9/UC10 - User profile update and delete", () => {
  it("requires auth for /users/me (401 without token)", async () => {
    const response = await request(app).get("/users/me");
    expect(response.status).toBe(401);
  });

  it("rejects invalid token for /users/me (401)", async () => {
    const response = await request(app).get("/users/me").set("Authorization", "Bearer not-a-real-token");
    expect(response.status).toBe(401);
  });

  it("returns current user profile for authenticated user", async () => {
    const token = await getSeedToken();
    const response = await request(app).get("/users/me").set("Authorization", `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe("seed@example.com");
  });

  it("rejects empty update body (400)", async () => {
    const token = await getSeedToken();

    const response = await request(app)
      .patch("/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects invalid email update (400)", async () => {
    const token = await getSeedToken();

    const response = await request(app)
      .patch("/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ email: "not-an-email" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("updates profile (happy path)", async () => {
    const token = await getSeedToken();

    const response = await request(app)
      .patch("/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ fullName: "Updated Seed User" });

    expect(response.status).toBe(200);
    expect(response.body.user.fullName).toBe("Updated Seed User");
  });

  it("prevents updating email to an existing email (409)", async () => {
    await request(app).post("/auth/register").send({
      fullName: "Other",
      email: "existing@example.com",
      password: "Password123!"
    });

    const token = await getSeedToken();

    const response = await request(app)
      .patch("/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ email: "existing@example.com" });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
  });

  it("deletes account and returns cancellation info (UC10)", async () => {
    await request(app).post("/auth/register").send({
      fullName: "Delete Me",
      email: "deleteme@example.com",
      password: "Password123!"
    });

    const loginResponse = await request(app).post("/auth/login").send({
      email: "deleteme@example.com",
      password: "Password123!"
    });

    const token = loginResponse.body.token;

    const deleteResponse = await request(app).delete("/users/me").set("Authorization", `Bearer ${token}`);
    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.deletedUserId).toBeTruthy();
  });
});
