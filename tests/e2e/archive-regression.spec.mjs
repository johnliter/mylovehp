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
