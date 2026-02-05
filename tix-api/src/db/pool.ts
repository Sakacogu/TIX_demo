import { Pool } from "pg";
import { env } from "../config/env.js";

function pickDatabaseUrl(): string {
  const isTestEnvironment = env.NODE_ENV === "test";
  if (isTestEnvironment && env.DATABASE_URL_TEST) return env.DATABASE_URL_TEST;
  return env.DATABASE_URL;
}

export const databasePool = new Pool({
  connectionString: pickDatabaseUrl()
});

databasePool.on("error", (error) => {
  console.error("Unexpected database error:", error);
});
