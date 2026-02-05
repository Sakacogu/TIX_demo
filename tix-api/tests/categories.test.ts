import request from "supertest";
import { describe, it, expect } from "vitest";
import { app, getSeedToken } from "./helpers.js";

describe("Categories CRUD", () => {
  it("lists categories", async () => {
    const response = await request(app).get("/categories");
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.categories)).toBe(true);
  });

  it("rejects category creation without auth (401)", async () => {
    const response = await request(app).post("/categories").send({ name: "New Category" });
    expect(response.status).toBe(401);
  });

  it("rejects category creation with invalid token (401)", async () => {
    const response = await request(app)
      .post("/categories")
      .set("Authorization", "Bearer not-a-real-token")
      .send({ name: "New Category" });
    expect(response.status).toBe(401);
  });

  it("rejects category creation with invalid body (400)", async () => {
    const token = await getSeedToken();
    const response = await request(app)
      .post("/categories")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "A" });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("creates, updates, and deletes a category", async () => {
    const token = await getSeedToken();

    const createResponse = await request(app)
      .post("/categories")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Test Category" });
    expect(createResponse.status).toBe(201);
    const categoryId = createResponse.body.category.id;

    const updateResponse = await request(app)
      .patch(`/categories/${categoryId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Test Category Updated" });
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.category.name).toBe("Test Category Updated");

    const deleteResponse = await request(app)
      .delete(`/categories/${categoryId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.deletedCategoryId).toBe(categoryId);
  });

  it("rejects deleting category that is in use (409)", async () => {
    const token = await getSeedToken();
    const response = await request(app)
      .delete("/categories/1")
      .set("Authorization", `Bearer ${token}`);
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
  });
});
