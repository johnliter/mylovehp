import { test } from "node:test";
import assert from "node:assert/strict";
import { ringModel, treeModel } from "../../anniversaries/nineyearanniversary/js/growth.js";
import { ringsSVG, treeSVG } from "../../anniversaries/nineyearanniversary/js/art.js";

test("exactly nine rings, 2018 through 2026, growing outward", () => {
  const { rings } = ringModel();
  assert.equal(rings.length, 9);
  assert.deepEqual(rings.map((r) => r.year), [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]);
  rings.slice(1).forEach((r, i) => assert.ok(r.radius > rings[i].radius));
});

test("artwork is deterministic", () => {
  assert.equal(ringsSVG(), ringsSVG());
  assert.equal(treeSVG(), treeSVG());
  assert.deepEqual(treeModel().levels.length, treeModel().levels.length);
});

test("no NaN leaks into SVG paths", () => {
  assert.ok(!/NaN|undefined/.test(ringsSVG() + treeSVG()));
});
