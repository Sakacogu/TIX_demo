import fs from "node:fs";
import path from "node:path";
import { databasePool } from "./pool.js";

export async function resetDatabase(): Promise<void> {
  const schemaFilePath = path.resolve(process.cwd(), "sql", "schema.sql");
  const seedFilePath = path.resolve(process.cwd(), "sql", "seed.sql");

  const schemaSql = fs.readFileSync(schemaFilePath, "utf-8");
  const seedSql = fs.readFileSync(seedFilePath, "utf-8");

  const client = await databasePool.connect();
  try {
    await client.query(schemaSql);
    await client.query(seedSql);
  } finally {
    client.release();
  }
}
