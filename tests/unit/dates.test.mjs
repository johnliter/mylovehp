import { test } from "node:test";
import assert from "node:assert/strict";
import { dateInZone, daysBetween, yearsMarried, measureSentence, WEDDING, NINTH } from "../../anniversaries/nineyearanniversary/js/dates.js";

test("nine years is 3,287 days (two leap days: 2020, 2024)", () => {
  assert.equal(daysBetween(WEDDING, NINTH), 9 * 365 + 2);
});

test("years only complete on December 27", () => {
  assert.equal(yearsMarried({ y: 2026, m: 12, d: 26 }), 8);
  assert.equal(yearsMarried({ y: 2026, m: 12, d: 27 }), 9);
  assert.equal(yearsMarried({ y: 2027, m: 1, d: 1 }), 9);
  assert.equal(yearsMarried({ y: 2017, m: 12, d: 27 }), 0);
});

test("calendar date follows America/Chicago, not UTC", () => {
  // 05:30 UTC on Dec 27 is still 11:30 pm on Dec 26 in Chicago (CST, UTC-6)
  assert.deepEqual(dateInZone(new Date("2026-12-27T05:30:00Z")), { y: 2026, m: 12, d: 26 });
  assert.deepEqual(dateInZone(new Date("2026-12-27T06:00:00Z")), { y: 2026, m: 12, d: 27 });
  // DST: 04:30 UTC in July is 11:30 pm the previous day (CDT, UTC-5)
  assert.deepEqual(dateInZone(new Date("2026-07-04T04:30:00Z")), { y: 2026, m: 7, d: 3 });
});

test("measure sentence across the anniversary", () => {
  assert.equal(measureSentence({ y: 2026, m: 12, d: 9 }), "Today is day 3,269 of our marriage. Nine years arrives in 18 days.");
  assert.equal(measureSentence({ y: 2026, m: 12, d: 26 }), "Today is day 3,286 of our marriage. Nine years arrives tomorrow.");
  assert.equal(measureSentence({ y: 2026, m: 12, d: 27 }), "Today we have been married nine years — 3,287 days, and every one of them counts.");
  assert.equal(measureSentence({ y: 2027, m: 3, d: 1 }), "Nine years and counting — today is day 3,351 of our marriage.");
  assert.equal(measureSentence({ y: 2027, m: 12, d: 27 }), "Today we have been married ten years — 3,652 days, and every one of them counts.");
});
