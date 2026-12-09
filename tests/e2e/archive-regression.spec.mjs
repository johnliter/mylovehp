import { test, expect } from "@playwright/test";

// The archive homepage and earlier creations must keep working.
const PREVIOUS = [
  "birthdays/thirtyfirst/index.html",
  "poems/poem10012024.html",
  "anniversaries/sevenyearanniversary/index.html",
  "holidays/valentines/index.html",
  "mothersday/index.html",
  "birthdays/thirtysecond/32bday.html"
];

test("archive homepage renders its memories, and every card's page and image exist", async ({ page, request }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  await expect(page.locator(".memory-card").first()).toBeVisible();
  const cards = await page.$$eval(".memory-card", (cs) => cs.map((c) => ({ href: c.href, img: c.querySelector("img").src })));
  expect(cards.length).toBeGreaterThanOrEqual(PREVIOUS.length);
  for (const { href, img } of cards) {
    expect((await request.get(href)).status(), href).toBe(200);
    expect((await request.get(img)).status(), img).toBe(200);
  }
  expect(errors).toEqual([]);
});

for (const path of PREVIOUS) {
  test(`previous experience still loads: ${path}`, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(200);
  });
}

test("the Chapter IX memory card appears with its cover", async ({ page }) => {
  await page.goto("./");
  const card = page.locator('.memory-card[href="anniversaries/nineyearanniversary/index.html"]');
  await expect(card).toBeVisible();
  await expect(card.locator("h3")).toHaveText("Chapter IX — Still Becoming Us");
  await card.locator("img").scrollIntoViewIfNeeded();
  await expect.poll(() => card.locator("img").evaluate((i) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  await page.locator('[data-filter="anniversary"]').click();
  await expect(page.locator(".memory-card")).toHaveCount(2);
});

test.describe("service worker", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "Offline emulation with service workers verified in Chromium.");

  test("serves visited pages offline, falls back only for navigations, and never caches errors", async ({ page, context }) => {
    await page.goto("./");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); // now controlled
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await page.goto("anniversaries/nineyearanniversary/index.html");
    await page.waitForLoadState("networkidle");

    // a 404 must not be cached
    await page.evaluate(() => fetch("does-not-exist.png").catch(() => {}));
    const cachedMissing = await page.evaluate(async () => !!(await caches.match("does-not-exist.png")));
    expect(cachedMissing).toBe(false);

    await context.setOffline(true);
    await page.goto("anniversaries/nineyearanniversary/index.html");
    await expect(page.locator("h1")).toContainText("Chapter IX");

    // an unvisited page falls back to the archive homepage
    await page.goto("poems/poem10012024.html");
    await expect(page.locator(".brand")).toBeVisible();

    // a non-navigation request is never answered with HTML
    const imageType = await page.evaluate(() => fetch("images/not-cached.png").then((r) => r.headers.get("content-type")).catch(() => "network-error"));
    expect(imageType).toBe("network-error");
    await context.setOffline(false);
  });
});
