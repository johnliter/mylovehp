// Renders the static no-JavaScript fallbacks for Chapter IX from the same
// procedural code the browser uses. Run: npm run art (from tests/).
import { writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { ringsSVG, seasonSVG, treeSVG } from "../../anniversaries/nineyearanniversary/js/art.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, "../../anniversaries/nineyearanniversary/assets/art");
await mkdir(out, { recursive: true });

const files = {
  "rings.svg": ringsSVG({ standalone: true }),
  "tree.svg": treeSVG({ standalone: true }),
  ...Object.fromEntries(["winter", "spring", "summer", "autumn"].map((s) => [`season-${s}.svg`, seasonSVG(s, { standalone: true })]))
};
for (const [name, svg] of Object.entries(files)) {
  await writeFile(path.join(out, name), svg + "\n");
  console.log(`${name.padEnd(20)} ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);
}
