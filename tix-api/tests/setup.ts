import { beforeEach, afterAll } from "vitest";
import { resetDatabase } from "../src/db/reset.js";
import { databasePool } from "../src/db/pool.js";

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await databasePool.end();
});
