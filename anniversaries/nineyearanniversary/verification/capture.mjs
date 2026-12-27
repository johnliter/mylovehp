import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(new URL("../../../tests/package.json", import.meta.url));
const { chromium } = require("@playwright/test");
const out = fileURLToPath(new URL("screenshots/", import.meta.url));
const browser = await chromium.launch();
const url = "http://127.0.0.1:4173/mylovehp/anniversaries/nineyearanniversary/";

for (const [name, viewport] of [["desktop", { width: 1440, height: 1000 }], ["mobile", { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
  await page.clock.setFixedTime(new Date("2026-12-27T18:00:00Z"));
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(25);
  }
  await page.screenshot({ path: `${out}/${name}-full.png`, fullPage: true });
  for (const id of ["opening", "began", "seasons", "built", "letters", "unfinished"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await page.locator(`#${id}`).screenshot({ path: `${out}/${name}-${id}.png` });
  }
  await page.locator("#letter-8 button").click();
  await page.screenshot({ path: `${out}/${name}-reader.png` });
  await page.locator("[data-reader-close]").click();
  await page.locator("#anniversary-letter").screenshot({ path: `${out}/${name}-final-letter.png` });
  if (name === "desktop") {
    await page.pdf({ path: `${out}/anniversary-letter.pdf`, format: "Letter", printBackground: true, tagged: true });
    await page.emulateMedia({ media: "print" });
    await page.screenshot({ path: `${out}/print-letter.png`, fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log("Captured desktop and mobile chapters, readers, final letters, and print PDF.");
