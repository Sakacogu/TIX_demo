import request from "supertest";
import { describe, it, expect } from "vitest";
import { app } from "./helpers.js";
import { databasePool } from "../src/db/pool.js";

describe("UC4/UC5 - Auth (register/login)", () => {
  it("registers a new user (happy path) and does not return password hash", async () => {
    const response = await request(app).post("/auth/register").send({
      fullName: "Sara Test",
      email: "sara.test@example.com",
      password: "Password123!"
    });

    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe("sara.test@example.com");
    expect(response.body.user).not.toHaveProperty("password_hash");
    expect(response.body.user).not.toHaveProperty("passwordHash");

    const dbResult = await databasePool.query<{ password_hash: string }>(
      "SELECT password_hash FROM users WHERE email = $1",
      ["sara.test@example.com"]
    );
    const storedHash = dbResult.rows[0]?.password_hash;
    expect(storedHash).toBeTruthy();
    expect(storedHash).not.toBe("Password123!");
  });

  it("prevents duplicate email registration (409)", async () => {
    await request(app).post("/auth/register").send({
      fullName: "Sara Test",
      email: "dup@example.com",
      password: "Password123!"
    });

    const response = await request(app).post("/auth/register").send({
      fullName: "Sara Test 2",
      email: "dup@example.com",
      password: "Password123!"
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
  });

  it("returns validation errors for invalid email (400)", async () => {
    const response = await request(app).post("/auth/register").send({
      fullName: "Sara Test",
      email: "not-an-email",
      password: "Password123!"
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns validation errors when required fields are missing (400)", async () => {
    const response = await request(app).post("/auth/register").send({
      fullName: "Missing Password",
      email: "missing@example.com"
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("logs in with correct credentials (happy path)", async () => {
    const response = await request(app).post("/auth/login").send({
      email: "seed@example.com",
      password: "Password123!"
    });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeTruthy();
    expect(response.body.user.email).toBe("seed@example.com");
  });

  it("rejects invalid credentials (401)", async () => {
    const response = await request(app).post("/auth/login").send({
      email: "seed@example.com",
      password: "WrongPassword"
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });
});
