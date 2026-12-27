import { defineConfig, devices } from "@playwright/test";

const PORT = 4174;
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  fullyParallel: true,
  reporter: [["list"], ["json", { outputFile: "test-results/results.json" }]],
  use: { baseURL: `http://127.0.0.1:${PORT}/mylovehp/` },
  webServer: { command: `PORT=${PORT} node server.mjs`, url: `http://127.0.0.1:${PORT}/mylovehp/`, reuseExistingServer: true },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    // WebKit needs system libraries this Arch host does not have; opt in with WEBKIT=1 where available.
    ...(process.env.WEBKIT ? [{ name: "webkit", use: { ...devices["Desktop Safari"] } }] : []),
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } }
  ]
});
