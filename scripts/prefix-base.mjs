// Moves a built site under a sub-path, for hosts like GitHub Pages project
// sites (https://user.github.io/<repo>/). Pages are written with root-relative
// links ("/roman/"), so this rewrites dist/ after `astro build`:
//
//   SITE_URL=https://user.github.io npm run build
//   node scripts/prefix-base.mjs /roman-coin-archive
//
// Not needed when the site is served from the root of its own domain.

import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

const base = (process.argv[2] || "").replace(/\/+$/, "");
if (!/^\/[\w.-]+(\/[\w.-]+)*$/.test(base)) {
  console.error("Usage: node scripts/prefix-base.mjs /sub-path");
  process.exit(1);
}
const site = (process.env.SITE_URL || "").replace(/\/+$/, "");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const b = esc(base.slice(1));

const rules = [
  // href="/x", src="/x", content="/x" (not protocol-relative "//", not already prefixed)
  [new RegExp(`((?:href|src|action|content)=["'])/(?!/|${b}(?:/|["']))`, "g"), `$1${base}/`],
];
if (site) rules.push([new RegExp(`${esc(site)}/(?!${b}(?:/|\\b))`, "g"), `${site}${base}/`]);

let files = 0;
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!/\.(html|xml|txt|json|webmanifest)$/.test(name)) continue;
    const before = readFileSync(p, "utf8");
    let after = before;
    for (const [re, to] of rules) after = after.replace(re, to);
    if (after !== before) { writeFileSync(p, after); files++; }
  }
}
walk("dist");
console.log(`✓ Prefixed links with ${base} in ${files} files`);
