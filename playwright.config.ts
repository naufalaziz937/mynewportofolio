import { randomBytes } from "node:crypto";
import { defineConfig } from "@playwright/test";
process.env.NZWN_TEST_KEY ??= randomBytes(32).toString("hex");
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 60000,
  reporter: "list",
  use: {
    channel: process.env.PW_CHANNEL || "chrome",
    baseURL: "http://127.0.0.1:3219",
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node tests/server.mjs",
    url: "http://127.0.0.1:3219/api/health",
    timeout: 120000,
    reuseExistingServer: false,
  },
});
