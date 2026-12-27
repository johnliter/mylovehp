import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(new URL("../../../tests/package.json", import.meta.url));
const { test, expect } = require("@playwright/test");
const approved = JSON.parse(readFileSync(new URL("approved-copy.json", import.meta.url)));
const PAGE = "anniversaries/nineyearanniversary/index.html";

test("approved copy is exact in all nine readers and the final letter", async ({ page }) => {
  await page.goto(PAGE);
  for (const [index, letter] of approved.letters.entries()) {
    const item = page.locator(`#letter-${index + 1}`);
    await expect(item.locator(".letter-open-title")).toHaveText(letter.title);
    expect(await item.locator(".letter-body p").allTextContents()).toEqual(letter.paragraphs);
    await item.locator("button").click();
    const dialog = page.locator("dialog");
    await expect(dialog.locator("#reader-title")).toHaveText(letter.title);
    await expect(dialog.locator(".letter-body")).toBeVisible();
    expect(await dialog.locator(".letter-body p").allTextContents()).toEqual(letter.paragraphs);
    await dialog.locator("[data-reader-close]").click();
  }
  await expect(page.locator("[data-letters-progress]")).toHaveText("All nine letters opened");
  const final = page.locator("#anniversary-letter");
  await expect(final.locator(".salutation")).toHaveText(approved.final.salutation);
  expect(await final.locator(":scope > p:not(.salutation):not(.signoff)").allTextContents())
    .toEqual([...approved.final.paragraphs, approved.final.greeting]);
  await expect(final.locator(".signature")).toHaveText(approved.final.signature);
  await expect(final.locator(".signoff time")).toHaveText(approved.final.date);
  await page.reload();
  await expect(page.locator("[data-letters-progress]")).toHaveText("All nine letters opened");
});

test("letters stay readable when modal dialogs are unsupported", async ({ page }) => {
  await page.addInitScript(() => { HTMLDialogElement.prototype.showModal = undefined; });
  await page.goto(PAGE);
  for (let i = 1; i <= 9; i++) await expect(page.locator(`#letter-${i} .letter-body`)).toBeVisible();
  await expect(page.locator(".letter-open")).toHaveCount(0);
});

test("malformed saved progress does not interrupt enhancement", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem("chapter-ix:letters-read", '{"unexpected":true}'));
  await page.goto(PAGE);
  await page.locator("#letter-1 button").click();
  await expect(page.locator("[data-letters-progress]")).toHaveText("1 of 9 letters opened");
  await expect(page.locator("[data-measure]")).not.toHaveText("Married December 27, 2017. Nine rings, and still growing.");
  expect(errors).toEqual([]);
});

test("season transitions and chapter navigation follow the reader", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(PAGE);
  for (const season of ["winter", "spring", "summer", "autumn"]) {
    await page.locator(`.season[data-season="${season}"]`).evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect(page.locator("#seasons")).toHaveAttribute("data-season", season);
  }
  for (const id of ["began", "seasons", "built", "letters", "unfinished"]) {
    await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ block: "start" }));
    await expect(page.locator(`.chapter-rail a[href="#${id}"]`)).toHaveAttribute("aria-current", "true");
  }
});

test("print button invokes printing and all approved final paragraphs survive print styles", async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { window.printRequested = true; }; });
  await page.goto(PAGE);
  await page.locator("[data-print]").click();
  expect(await page.evaluate(() => window.printRequested)).toBe(true);
  await page.emulateMedia({ media: "print" });
  for (const p of await page.locator("#anniversary-letter > p").all()) await expect(p).toBeVisible();
  await expect(page.locator("[data-print]")).toBeHidden();
});

test("normal motion finishes the rings and growing tree", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(PAGE);
  await expect(page.locator(".rings-art .ring-line").last()).toHaveCSS("stroke-dashoffset", /^0(?:px)?$/, { timeout: 8000 });
  await page.locator(".tree-stage").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(page.locator(".tree-art")).toHaveClass(/is-grown/);
  await expect(page.locator(".tree-art .constellation .star").last()).toHaveCSS("opacity", "1", { timeout: 10000 });
});

test("release worker removes v3 cache and serves updated navigation and data", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Service-worker lifecycle emulation is verified in desktop and mobile Chromium.");
  await page.goto(PAGE);
  await page.evaluate(async () => {
    const cache = await caches.open("our-story-v3");
    await cache.put("/mylovehp/old-release-marker", new Response("old release"));
  });
  await page.goto("./");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(["our-story-v4"]);
  await page.reload();
  const result = await page.evaluate(async () => {
    const cache = await caches.open("our-story-v4");
    await cache.put("/mylovehp/data/memories.json", new Response('{"memories":[]}'));
    const data = await fetch("data/memories.json").then((r) => r.json());
    await cache.put("/mylovehp/anniversaries/nineyearanniversary/index.html", new Response("stale page", { headers: { "Content-Type": "text/html" } }));
    return data.memories.some((memory) => memory.id === "anniversary-9");
  });
  expect(result).toBe(true);
  await page.goto(PAGE);
  await expect(page.locator("#letter-1 .letter-open-title")).toHaveText(approved.letters[0].title);
});
