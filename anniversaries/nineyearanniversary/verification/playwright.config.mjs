import original from "../../../tests/playwright.config.mjs";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../../", import.meta.url));
export default {
  ...original,
  testDir: repo,
  testMatch: ["tests/e2e/*.spec.mjs", "anniversaries/nineyearanniversary/verification/*.spec.mjs"],
  outputDir: fileURLToPath(new URL("test-results/", import.meta.url)),
  reporter: [["list"], ["json", { outputFile: fileURLToPath(new URL("results/browser-results.json", import.meta.url)) }]],
  workers: 3,
  webServer: { ...original.webServer, cwd: `${repo}/tests` }
};
