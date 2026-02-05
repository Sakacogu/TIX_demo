import { resetDatabase } from "./reset.js";
import "dotenv/config";

resetDatabase()
  .then(() => {
    console.log("✅ Database reset complete.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Database reset failed:", error);
    process.exit(1);
  });
