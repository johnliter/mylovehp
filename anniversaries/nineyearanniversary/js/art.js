/**
 * Chapter IX — art.js
 *
 * Turns the procedural models in growth.js into SVG markup. Pure string
 * output: the browser injects it inline (so it can animate) and Node writes
 * the same markup to assets/art/*.svg as the static fallback.
 */
import { ringModel, treeModel, leafPath, blossomPath, CONSTELLATION, backgroundStars, rng } from "./growth.js";

export const PALETTE = {
  forest: "#131B18",
  evergreen: "#34483B",
  leaf: "#5E7A5F",
  gold: "#C8A977",
  parchment: "#F2E9DA",
  rosewood: "#88645A",
  blush: "#B98C7E"
};
const P = PALETTE;

/* ------------------------------------------------------------------ */
/* Opening: nine tree rings                                           */
/* ------------------------------------------------------------------ */
export function ringsSVG({ standalone = false } = {}) {
  const m = ringModel();
  const ns = standalone ? ' xmlns="http://www.w3.org/2000/svg"' : "";
  const rings = m.rings
    .map(
      (ring, i) => `
    <g class="ring" style="--i:${i}">
      <path class="ring-fine" d="${ring.fine}" fill="none" stroke="${P.gold}" stroke-opacity=".28" stroke-width="1" pathLength="1"/>
      <path class="ring-line" d="${ring.d}" fill="none" stroke="${P.gold}" stroke-width="${(1.2 + i * 0.12).toFixed(2)}" pathLength="1"/>
    </g>`
    )
    .join("");
  return `<svg${ns} class="rings-art" viewBox="-480 -480 960 960" role="img" aria-labelledby="rings-title">
  <title id="rings-title">Nine tree rings, one for each year of marriage from 2018 to 2026</title>
  <defs>
    <radialGradient id="ring-glow" cx="0" cy="0" r="480" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${P.gold}" stop-opacity=".16"/>
      <stop offset=".55" stop-color="${P.gold}" stop-opacity=".05"/>
      <stop offset="1" stop-color="${P.gold}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle class="ring-glow" r="470" fill="url(#ring-glow)"/>
  <path class="ring-rays" d="${m.rays}" stroke="${P.gold}" stroke-opacity=".12" stroke-width=".8" fill="none"/>
  <circle class="ring-pith" r="${m.pith.r}" fill="${P.gold}"/>${rings}
</svg>`;
}

/* ------------------------------------------------------------------ */
/* Chapter Two: one branch, four seasons                              */
/* ------------------------------------------------------------------ */
const SEASON_BRANCH = {
  seed: 1227,
  x: 70,
  y: 860,
  angle: -1.02,
  length: 175,
  width: 20,
  depth: 6,
  spread: 0.72,
  upward: 0.12,
  leafScale: 1.7,
  leafCount: 4
};

function hatchedDisc({ cx, cy, r, color, opacity }) {
  let lines = "";
  for (let y = cy - r + 6; y < cy + r; y += 9) {
    const half = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy)));
    lines += `M${(cx - half).toFixed(1)} ${y.toFixed(1)}H${(cx + half).toFixed(1)}`;
  }
  return `<g opacity="${opacity}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="1.4"/><path d="${lines}" stroke="${color}" stroke-width=".8"/></g>`;
}

function branchMarkup(model, color = P.gold) {
  return model.levels
    .map((l) => `<path d="${l.d}" fill="none" stroke="${color}" stroke-width="${Math.max(1, l.width).toFixed(1)}" stroke-linecap="round"/>`)
    .join("");
}

export function seasonSVG(season, { standalone = false } = {}) {
  const ns = standalone ? ' xmlns="http://www.w3.org/2000/svg"' : "";
  const m = treeModel(SEASON_BRANCH);
  const r = rng(season.length * 97 + 11);
  let extra = "";
  let disc = "";

  if (season === "winter") {
    disc = hatchedDisc({ cx: 600, cy: 250, r: 120, color: P.parchment, opacity: 0.35 });
    // snow resting on the upper edge of the heavier limbs
    extra += m.levels
      .slice(0, 4)
      .map((l) => `<path d="${l.d}" transform="translate(0 ${(-l.width * 0.42).toFixed(1)})" fill="none" stroke="${P.parchment}" stroke-width="${(l.width * 0.32).toFixed(1)}" stroke-linecap="round" stroke-dasharray="${(l.width * 2.4).toFixed(0)} ${(l.width * 1.6).toFixed(0)}" opacity=".9"/>`)
      .join("");
    let flakes = "";
    for (let k = 0; k < 46; k++) flakes += `<circle cx="${(r() * 800).toFixed(0)}" cy="${(r() * 900).toFixed(0)}" r="${(1 + r() * 2.2).toFixed(1)}"/>`;
    extra += `<g fill="${P.parchment}" opacity=".55">${flakes}</g>`;
  }

  if (season === "spring") {
    disc = hatchedDisc({ cx: 600, cy: 250, r: 120, color: P.blush, opacity: 0.35 });
    let leaves = "";
    let blooms = "";
    m.tips.forEach(([x, y, a], i) => {
      if (i % 2 === 0) leaves += leafPath({ x: x + 8, y: y - 5, a: a - 0.6, s: 11 });
      if (i % 3 === 0) blooms += blossomPath(x, y, 9, r() * 6);
    });
    extra += `<path d="${leaves}" fill="${P.leaf}" opacity=".9"/><path d="${blooms}" fill="${P.blush}" stroke="${P.parchment}" stroke-width=".6"/>`;
  }

  if (season === "summer") {
    disc = hatchedDisc({ cx: 600, cy: 250, r: 120, color: P.gold, opacity: 0.45 });
    const dark = m.leaves.filter((l) => l.tone < 0.55).map(leafPath).join("");
    const light = m.leaves.filter((l) => l.tone >= 0.55).map(leafPath).join("");
    extra += `<path d="${dark}" fill="${P.leaf}"/><path d="${light}" fill="${P.gold}" opacity=".85"/>`;
  }

  if (season === "autumn") {
    disc = hatchedDisc({ cx: 600, cy: 250, r: 120, color: P.gold, opacity: 0.3 });
    const kept = m.leaves.filter((_, i) => i % 3 === 0);
    const gold = kept.filter((l) => l.tone < 0.6).map(leafPath).join("");
    const rose = kept.filter((l) => l.tone >= 0.6).map(leafPath).join("");
    let falling = "";
    for (let k = 0; k < 14; k++) falling += leafPath({ x: 140 + r() * 600, y: 560 + r() * 320, a: r() * 6.2, s: 7 + r() * 4 });
    extra += `<path d="${gold}" fill="${P.gold}"/><path d="${rose}" fill="${P.blush}"/><path d="${falling}" fill="${P.gold}" opacity=".55"/>`;
  }

  return `<svg${ns} viewBox="0 0 800 900" aria-hidden="true" focusable="false">${disc}${branchMarkup(m, P.gold)}${extra}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Chapter Five: the completed tree and nine stars                   */
/* ------------------------------------------------------------------ */
export function treeSVG({ standalone = false, seed = 1712 } = {}) {
  const ns = standalone ? ' xmlns="http://www.w3.org/2000/svg"' : "";
  const m = treeModel({ seed, x: 500, y: 1240, length: 190, width: 32, depth: 8, spread: 0.66, upward: 0.1, leafScale: 1.9, leafCount: 3, taper: 0.7 });

  const branches = m.levels
    .map((l) => `<path class="tree-level" style="--l:${l.level}" d="${l.d}" fill="none" stroke="${P.gold}" stroke-width="${Math.max(0.8, l.width).toFixed(1)}" stroke-linecap="round"/>`)
    .join("");

  const groups = { gold: "", leaf: "", blush: "" };
  for (const leaf of m.leaves) {
    const key = leaf.tone < 0.06 ? "blush" : leaf.tone < 0.5 ? "leaf" : "gold";
    groups[key] += leafPath(leaf);
  }
  const leaves = `<g class="tree-leaves"><path d="${groups.blush}" fill="${P.blush}" opacity=".9"/><path d="${groups.leaf}" fill="${P.leaf}" opacity=".92"/><path d="${groups.gold}" fill="${P.gold}" opacity=".9"/></g>`;

  // roots and ground
  const r = rng(77);
  let roots = "";
  for (let k = 0; k < 7; k++) {
    const dir = k % 2 ? 1 : -1;
    const spread = 40 + r() * 190;
    roots += `M500 1240Q${(500 + dir * spread * 0.4).toFixed(0)} ${(1262 + r() * 20).toFixed(0)} ${(500 + dir * spread).toFixed(0)} ${(1275 + r() * 40).toFixed(0)}`;
  }
  let ground = "";
  for (let x = 120; x < 880; x += 14) ground += `M${x} ${(1244 + Math.sin(x / 40) * 2).toFixed(1)}l-7 ${(8 + (x % 3) * 3).toFixed(0)}`;

  const bg = backgroundStars({ count: 80, w: 1000, h: 420 })
    .map((s) => `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" opacity="${s.o}"/>`)
    .join("");

  const line = CONSTELLATION.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");
  const stars = CONSTELLATION.map(
    ([x, y], i) => `<g class="star" style="--s:${i}" transform="translate(${x} ${y})"><path d="M0-11L2.2-2.2 11 0 2.2 2.2 0 11-2.2 2.2-11 0-2.2-2.2Z" fill="${P.parchment}"/><circle r="3.2" fill="${P.gold}"/></g>`
  ).join("");

  return `<svg${ns} class="tree-art" viewBox="0 0 1000 1320" role="img" aria-labelledby="tree-title">
  <title id="tree-title">A fully grown tree in gold linework beneath nine stars joined in a gentle arc</title>
  <g class="sky-stars" fill="${P.parchment}">${bg}</g>
  <path class="constellation-line" d="${line}" fill="none" stroke="${P.gold}" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="2 6"/>
  <g class="constellation">${stars}</g>
  <g class="tree-growth">
    <path class="tree-roots" d="${roots}" fill="none" stroke="${P.gold}" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/>
    <path class="tree-ground" d="M90 1243H910${ground}" fill="none" stroke="${P.gold}" stroke-opacity=".35" stroke-width="1"/>
    ${branches}
    ${leaves}
  </g>
</svg>`;
}
