import { defineConfig, devices } from "@playwright/test";

const BACKEND = "../whoami-backend";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:5180",
    ...devices["Pixel 7"],
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `pnpm --dir ${BACKEND} exec tsx src/server.ts`,
      url: "http://127.0.0.1:3100/health",
      reuseExistingServer: false,
      env: { PORT: "3100", CORS_ORIGIN: "http://127.0.0.1:5180" },
    },
    {
      command: "npx vite --host 127.0.0.1 --port 5180 --strictPort",
      url: "http://127.0.0.1:5180",
      reuseExistingServer: false,
      env: { VITE_SOCKET_URL: "http://127.0.0.1:3100" },
    },
  ],
});
