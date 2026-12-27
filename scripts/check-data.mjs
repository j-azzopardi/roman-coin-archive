#!/usr/bin/env node
// Enforces the accuracy rule before every build: every record cites sources
// that exist, and every cross-reference points at a real record.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/data");
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
const sources = read("sources.json");
const rulers = read("rulers.json");
const dynasties = read("dynasties.json");
const denominations = read("denominations.json");
const coinTypes = read("coinTypes.json");

const errors = [];
const ids = new Set(sources.map((s) => s.id));
const dup = (arr, key, label) => {
  const seen = new Set();
  for (const x of arr) { if (seen.has(x[key])) errors.push(`${label}: duplicate ${key} "${x[key]}"`); seen.add(x[key]); }
};
const cites = (label, list) => {
  if (!list?.length) errors.push(`${label}: no sources`);
  for (const s of list || []) if (!ids.has(s)) errors.push(`${label}: unknown source "${s}"`);
};

dup(sources, "id", "sources");
dup(rulers, "slug", "rulers");
dup(coinTypes, "id", "coinTypes");
for (const s of sources) if (!s.url && s.kind !== "catalogue") errors.push(`source ${s.id}: needs a url`);

const rulerSlugs = new Set(rulers.map((r) => r.slug));
const dynSlugs = new Set(dynasties.map((d) => d.slug));
const denomSlugs = new Set(denominations.map((d) => d.slug));
const reserved = new Set(["emperors", "twelve-caesars", "value", "for-sale", "guides", "denominations", "dynasties"]);

for (const d of dynasties) cites(`dynasty ${d.slug}`, d.sources);
for (const d of denominations) cites(`denomination ${d.slug}`, d.sources);
for (const r of rulers) {
  cites(`ruler ${r.slug}`, r.sources);
  if (reserved.has(r.slug)) errors.push(`ruler ${r.slug}: slug clashes with a site section`);
  if (r.dynasty && !dynSlugs.has(r.dynasty)) errors.push(`ruler ${r.slug}: unknown dynasty "${r.dynasty}"`);
  if (!r.match?.length || !r.ebayQuery) errors.push(`ruler ${r.slug}: needs ebayQuery and match terms`);
}
for (const t of coinTypes) {
  cites(`coinType ${t.id}`, t.sources);
  if (!rulerSlugs.has(t.ruler)) errors.push(`coinType ${t.id}: unknown ruler "${t.ruler}"`);
  if (!denomSlugs.has(t.denomination)) errors.push(`coinType ${t.id}: unknown denomination "${t.denomination}"`);
  if (!t.references?.length) errors.push(`coinType ${t.id}: needs at least one catalogue reference`);
  if (!t.match?.length) errors.push(`coinType ${t.id}: needs match terms for listings`);
}

if (errors.length) {
  console.error(`✗ ${errors.length} data problem(s):\n  ` + errors.join("\n  "));
  process.exit(1);
}
console.log(`✓ Data OK: ${rulers.length} rulers, ${coinTypes.length} coin types, ${denominations.length} denominations, ${sources.length} sources`);
