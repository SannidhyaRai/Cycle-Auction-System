import "dotenv/config";
import os from "os";
import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: "tests/setup/database.ts",
    // Files share one database, so they take turns.
    fileParallelism: false,
    // Server logs only matter when something fails.
    silent: "passed-only",
    // These win over backend/.env, so tests never use the real database or secret.
    env: {
      DB_NAME: process.env.TEST_DB_NAME || "cyclehub_test",
      DB_CONNECTION_LIMIT: "20",
      JWT_SECRET: "only-used-by-the-automated-tests-not-a-real-secret",
      FRONTEND_URL: "",
      TRUST_PROXY: "0",
      UPLOAD_DIR: path.join(os.tmpdir(), "cyclehub-test-uploads"),
    },
  },
});
