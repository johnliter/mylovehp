// Captures assets/cover.webp (1600x1000, the archive card's 16:10 ratio)
// from the real opening composition. Requires the dev server (npm run serve).
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const assets = path.resolve(here, "../../anniversaries/nineyearanniversary/assets");
const png = path.join(assets, "cover.tmp.png");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: "reduce" });
await page.goto(`http://127.0.0.1:${process.env.PORT || 4173}/mylovehp/anniversaries/nineyearanniversary/`);
await page.addStyleTag({ content: ".masthead, .chapter-rail, .invitation, .opening-quote, body::after { display: none !important; } .opening { min-height: 1000px; }" });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
await page.screenshot({ path: png, clip: { x: 0, y: 0, width: 1600, height: 1000 } });
await browser.close();
execFileSync("vips", ["copy", png, path.join(assets, "cover.webp") + "[Q=82,strip]"], { stdio: "ignore" });
execFileSync("rm", [png]);
console.log("wrote", path.join(assets, "cover.webp"));
