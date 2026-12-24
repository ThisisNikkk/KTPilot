import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 30000,
  expect: { timeout: 5000 },
  use: {
    baseURL: "http://127.0.0.1:3214",
    channel: process.platform === "win32" ? "chrome" : undefined,
  },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3214",
    url: "http://127.0.0.1:3214",
    timeout: 120000,
  },
});
