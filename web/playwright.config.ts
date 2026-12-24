import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 30000,
  expect: { timeout: 5000 },
  use: {
    baseURL: "http://localhost:3214",
    channel: process.platform === "win32" ? "chrome" : undefined,
  },
  webServer: {
    env: { CLERK_SECRET_KEY: "", NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "" },
    command: "npm run dev -- --port 3214",
    url: "http://localhost:3214",
    timeout: 120000,
  },
});
