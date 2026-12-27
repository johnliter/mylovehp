/**
 * Chapter IX — growth.js
 *
 * Pure, deterministic procedural artwork. No DOM access, so the exact same
 * code renders the animated inline SVG in the browser and the static
 * no-JavaScript fallback files (tests/tools/render-art.mjs).
 *
 * Every drawing is seeded: the rings and the tree look the same on every
 * visit, the way a real tree keeps its shape.
 */

/** Small, fast, seedable PRNG (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => Math.round(n * 10) / 10;
const TAU = Math.PI * 2;

/** Smooth closed curve through points (Catmull–Rom converted to cubic Béziers). */
export function closedCurve(points) {
  const n = points.length;
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + "Z";
}

/**
 * Nine organic growth rings, centred on 0,0.
 * Rings share low-frequency harmonics (so each year echoes the last) and add
 * their own small irregularities. Growth is slightly eccentric, as in real wood.
 */
export function ringModel({ count = 9, inner = 52, outer = 440, seed = 20171227, points = 120 } = {}) {
  const r = rng(seed);
  const shared = Array.from({ length: 4 }, (_, k) => ({ f: k + 2, p: r() * TAU, a: (0.45 + r() * 0.55) / (k + 1.6) }));
  const widths = Array.from({ length: count }, () => 0.72 + r() * 0.56);
  const total = widths.reduce((s, w) => s + w, 0);

  const rings = [];
  let radius = inner;
  for (let i = 0; i < count; i++) {
    const width = (widths[i] / total) * (outer - inner);
    radius += i === 0 ? 0 : width;
    const own = Array.from({ length: 3 }, () => ({ f: 5 + Math.floor(r() * 6), p: r() * TAU, a: 0.12 + r() * 0.22 }));
    const amp = 2.5 + radius * 0.05;
    const ox = (i / count) * 16;
    const oy = -(i / count) * 10;

    const outline = (shrink) => {
      const pts = [];
      for (let j = 0; j < points; j++) {
        const t = (j / points) * TAU;
        let wobble = 0;
        for (const h of shared) wobble += h.a * Math.sin(h.f * t + h.p);
        for (const h of own) wobble += h.a * 0.35 * Math.sin(h.f * t + h.p);
        const d = radius - shrink + amp * wobble;
        pts.push([ox + d * Math.cos(t), oy + d * Math.sin(t)]);
      }
      return closedCurve(pts);
    };

    rings.push({
      year: 2018 + i,
      radius,
      d: outline(0),
      // the faint "earlywood" line inside each ring gives the engraved texture
      fine: outline(Math.min(width * 0.38, 18))
    });
  }

  // medullary rays: short radial strokes, very faint
  let rays = "";
  for (let k = 0; k < 70; k++) {
    const t = r() * TAU;
    const a = inner * 0.8 + r() * (outer - inner) * 0.7;
    const b = a + 20 + r() * 90;
    rays += `M${f(a * Math.cos(t))} ${f(a * Math.sin(t))}L${f(b * Math.cos(t))} ${f(b * Math.sin(t))}`;
  }

  return { rings, rays, pith: { x: 0, y: 0, r: 7 } };
}

/**
 * A recursively branching tree. Branches are grouped by level so the browser
 * can reveal the tree generation by generation with only a handful of paths.
 */
export function treeModel({
  seed = 20261227,
  x = 500,
  y = 1060,
  angle = -Math.PI / 2,
  length = 210,
  width = 30,
  depth = 9,
  spread = 0.62,
  upward = 0.14,
  leafEvery = 1,
  leafScale = 1,
  leafCount = 3,
  taper = 0.66
} = {}) {
  const r = rng(seed);
  const levels = Array.from({ length: depth + 1 }, (_, i) => ({ level: i, width: 0, d: "" }));
  const leaves = [];
  const tips = [];

  function grow(x1, y1, a, len, w, level) {
    const bend = (r() - 0.5) * 0.55;
    const x2 = x1 + Math.cos(a) * len;
    const y2 = y1 + Math.sin(a) * len;
    const cx = x1 + Math.cos(a + bend) * len * 0.55;
    const cy = y1 + Math.sin(a + bend) * len * 0.55;
    levels[level].d += `M${f(x1)} ${f(y1)}Q${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}`;
    levels[level].width = w;

    if (level >= depth || len < 6) {
      tips.push([x2, y2, a]);
      if (r() < leafEvery) {
        const count = leafCount + Math.floor(r() * 3);
        for (let k = 0; k < count; k++) {
          leaves.push({
            x: x2 + (r() - 0.5) * 26 * leafScale,
            y: y2 + (r() - 0.5) * 22 * leafScale,
            a: a + (r() - 0.5) * 2.4,
            s: (5 + r() * 6) * leafScale,
            tone: r()
          });
        }
      }
      return;
    }

    const n = level > 1 && r() < 0.22 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const offset = (k - (n - 1) / 2) * spread * (level < 3 ? 1.25 : 1) * (0.8 + r() * 0.5);
      let next = a + offset + (r() - 0.5) * 0.25;
      next = next * (1 - upward) + angle * upward;
      grow(x2, y2, next, len * (0.7 + r() * 0.12), w * taper, level + 1);
    }
  }

  grow(x, y, angle, length, width, 0);
  return { levels: levels.filter((l) => l.d), leaves, tips };
}

/** Almond-shaped leaf path centred at x,y, pointing along angle a, size s. */
export function leafPath({ x, y, a, s }) {
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const tip = [x + ca * s, y + sa * s];
  const base = [x - ca * s, y - sa * s];
  const w = s * 0.45;
  const n1 = [x - sa * w, y + ca * w];
  const n2 = [x + sa * w, y - ca * w];
  return `M${f(base[0])} ${f(base[1])}Q${f(n1[0])} ${f(n1[1])} ${f(tip[0])} ${f(tip[1])}Q${f(n2[0])} ${f(n2[1])} ${f(base[0])} ${f(base[1])}Z`;
}

/** Five-petal blossom as a single path. */
export function blossomPath(x, y, s, rot = 0) {
  let d = "";
  for (let k = 0; k < 5; k++) {
    const a = rot + (k / 5) * TAU;
    d += leafPath({ x: x + Math.cos(a) * s * 0.9, y: y + Math.sin(a) * s * 0.9, a, s: s * 0.9 });
  }
  return d;
}

/**
 * The nine stars above the finished tree: a quiet nod to the cosmic seventh
 * anniversary, drawn as one gentle arc rather than a copy of that page.
 */
export const CONSTELLATION = [
  [190, 250], [270, 178], [362, 140], [452, 112], [540, 124],
  [628, 102], [716, 140], [796, 190], [856, 262]
];

export function backgroundStars({ seed = 9, count = 70, w = 1000, h = 420 } = {}) {
  const r = rng(seed);
  return Array.from({ length: count }, () => ({ x: f(r() * w), y: f(20 + r() * h), r: f(0.6 + r() * 1.3), o: f(0.25 + r() * 0.5) }));
}
