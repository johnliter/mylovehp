import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PAGE = "anniversaries/nineyearanniversary/index.html";
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Collect console errors, page errors, failed or out-of-base requests. */
function watch(page) {
  const problems = [];
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("requestfailed", (r) => problems.push(`failed: ${r.url()} ${r.failure()?.errorText}`));
  page.on("response", (r) => r.status() >= 400 && problems.push(`HTTP ${r.status()}: ${r.url()}`));
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith("http") && (url.hostname !== "127.0.0.1" || !url.pathname.startsWith("/mylovehp/")))
      problems.push(`outside project base or external: ${r.url()}`);
  });
  return problems;
}

async function scrollThrough(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 500) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(40);
  }
  await page.waitForTimeout(400);
}

test.describe("Chapter IX", () => {
  test("loads cleanly under the /mylovehp/ subdirectory with no external requests", async ({ page }) => {
    const problems = watch(page);
    await page.goto(PAGE);
    await expect(page.locator("h1")).toContainText("Chapter IX");
    await expect(page.locator("h1")).toContainText("Still Becoming Us.");
    await expect(page.locator(".dates")).toContainText("December 27, 2017");
    await expect(page.locator(".dates")).toContainText("December 27, 2026");
    await scrollThrough(page);
    expect(problems).toEqual([]);
  });

  test("all images load", async ({ page }) => {
    await page.goto(PAGE);
    await scrollThrough(page);
    const broken = await page.$$eval("img", (imgs) =>
      imgs.filter((i) => i.getAttribute("loading") !== "lazy" || i.getBoundingClientRect().height > 0)
        .filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src));
    expect(broken).toEqual([]);
  });

  test("five chapters and nine letters are present", async ({ page }) => {
    await page.goto(PAGE);
    for (const id of ["opening", "began", "seasons", "built", "letters", "unfinished"]) await expect(page.locator(`#${id}`)).toBeAttached();
    await expect(page.locator(".letters > li")).toHaveCount(9);
    await expect(page.locator(".rings-art .ring")).toHaveCount(9);
    await expect(page.locator(".season")).toHaveCount(4);
  });

  test("the rings and tree render inline from the procedural engine", async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('[data-art="rings"] svg.rings-art')).toBeVisible();
    await page.locator("#unfinished").scrollIntoViewIfNeeded();
    await expect(page.locator('[data-art="tree"] svg.tree-art')).toBeAttached();
    await expect(page.locator(".tree-art .constellation .star")).toHaveCount(9);
  });

  for (const width of [320, 375, 390, 430, 768, 1280, 1440, 1920]) {
    test(`no horizontal scrolling at ${width}px`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await context.newPage();
      await page.goto(PAGE);
      await scrollThrough(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(0);
      await context.close();
    });
  }

  test("keyboard: skip link, open a letter, step, close, and focus returns", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "WebKit does not Tab to links by default (macOS setting); covered in Chromium/Firefox.");
    await page.goto(PAGE);
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#letters$/);

    const first = page.locator("#letter-1 .letter-open");
    await first.focus();
    await page.keyboard.press("Enter");
    const dialog = page.locator("dialog[data-reader]");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator("#reader-title")).toHaveText("Your strength");
    const focusInside = await page.evaluate(() => document.querySelector("dialog[data-reader]").contains(document.activeElement));
    expect(focusInside).toBe(true);

    // the rest of the page is inert: Tab never lands on page content outside the modal
    // (browsers may legitimately move focus to their own toolbar, which leaves activeElement = body)
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press("Tab");
      const escaped = await page.evaluate(() => {
        const a = document.activeElement;
        return a && a !== document.body && !document.querySelector("dialog[data-reader]").contains(a) ? a.outerHTML.slice(0, 80) : null;
      });
      expect(escaped).toBeNull();
    }
    await dialog.locator("[data-reader-close]").focus();

    await page.keyboard.press("ArrowRight");
    await expect(dialog.locator("#reader-title")).toHaveText("Your heart");
    await expect(dialog.locator("[data-reader-count]")).toHaveText("2 of 9");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.locator("#letter-2 .letter-open")).toBeFocused();
    await expect(page.locator("[data-letters-progress]")).toHaveText("2 of 9 letters opened");
  });

  test("dialog closes from its close button and backdrop", async ({ page }) => {
    await page.goto(PAGE);
    const dialog = page.locator("dialog[data-reader]");
    await page.locator("#letter-9 .letter-open").click();
    await expect(dialog.locator("#reader-title")).toHaveText("The future we keep building");
    await dialog.locator("[data-reader-step='1']").click();
    await expect(dialog.locator("#reader-title")).toHaveText("Your strength"); // wraps around
    await dialog.locator("[data-reader-close]").click();
    await expect(dialog).toBeHidden();
    await page.locator("#letter-3 .letter-open").click();
    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
  });

  test("reduced motion shows everything in its final state", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(PAGE);
    const offset = await page.locator(".rings-art .ring-line").first().evaluate((el) => getComputedStyle(el).strokeDashoffset);
    expect(parseFloat(offset)).toBe(0);
    const hidden = await page.$$eval(".reveal", (els) => els.filter((e) => getComputedStyle(e).opacity !== "1").length);
    expect(hidden).toBe(0);
    await context.close();
  });

  test("readable without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(PAGE);
    await expect(page.locator("html")).not.toHaveClass(/js/);
    for (let i = 1; i <= 9; i++) await expect(page.locator(`#letter-${i} .letter-body`)).toBeVisible();
    await expect(page.locator("#anniversary-letter")).toBeVisible();
    await expect(page.locator(".opening-quote")).toBeVisible();
    await expect(page.locator(".reveal").first()).toHaveCSS("opacity", "1");
    await expect(page.locator('[data-art="rings"] img.art-fallback')).toBeVisible();
    await page.locator("#unfinished").scrollIntoViewIfNeeded();
    await expect(page.locator('[data-art="tree"] img.art-fallback')).toBeVisible();
    await context.close();
  });

  test("measure line uses America/Chicago calendar dates", async ({ page }) => {
    // 11:30 pm on Dec 26 in Chicago (05:30 UTC on the 27th): still the eve
    await page.clock.setFixedTime(new Date("2026-12-27T05:30:00Z"));
    await page.goto(PAGE);
    await expect(page.locator("[data-measure]")).toHaveText("Today is day 3,286 of our marriage. Nine years arrives tomorrow.");
    await page.clock.setFixedTime(new Date("2026-12-27T18:00:00Z"));
    await page.reload();
    await expect(page.locator("[data-measure]")).toContainText("married nine years — 3,287 days");
  });

  test("print shows only the anniversary letter", async ({ page }) => {
    await page.goto(PAGE);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#anniversary-letter")).toBeVisible();
    for (const sel of ["#opening", "#began", "#seasons", "#built", "#letters", ".masthead", ".coda", ".tree-stage"]) {
      await expect(page.locator(sel)).toBeHidden();
    }
  });

  test("every link resolves", async ({ page, request }) => {
    await page.goto(PAGE);
    const links = await page.$$eval("a[href]", (as) => as.map((a) => a.href));
    for (const href of new Set(links)) {
      const url = new URL(href);
      if (url.hash && url.pathname === new URL(page.url()).pathname) {
        expect(await page.locator(url.hash).count(), `anchor ${url.hash}`).toBe(1);
        continue;
      }
      const res = await request.get(url.origin + url.pathname);
      expect(res.status(), href).toBe(200);
    }
  });
});

test.describe("Accessibility (axe-core)", () => {
  test("page with JavaScript", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PAGE);
    await scrollThrough(page);
    const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test("open letter dialog", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PAGE);
    await page.locator("#letter-4 .letter-open").click();
    const results = await new AxeBuilder({ page }).include("dialog[data-reader]").withTags(WCAG).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test("page when the enhancement script never runs", async ({ page, browserName }) => {
    test.skip(browserName === "firefox", "Playwright's Firefox crashes inside axe when a module route is aborted; a standalone Firefox axe run of this state reported 0 violations (see MISSION-001-REPORT).");
    // axe needs JavaScript itself, so simulate "no enhancement" by blocking the module:
    // this also proves the inline safety timer restores the readable layout.
    await page.route("**/js/main.js", (route) => route.abort());
    await page.goto(PAGE);
    await expect(page.locator("html")).not.toHaveClass(/\bjs\b/, { timeout: 5000 });
    await expect(page.locator("#letter-1 .letter-body")).toBeVisible();
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});
