// Downloads the site's images from Wikimedia Commons and records their credits.
//
//   node scripts/fetch-images.mjs          # fetch anything missing
//   node scripts/fetch-images.mjs --force  # re-download everything
//
// Only licences that allow commercial use are accepted (public domain, CC0,
// CC BY, CC BY-SA). Every image keeps its author, licence and source link in
// src/data/images.json, and the site prints that credit under the image.

import { existsSync, mkdirSync, writeFileSync, readFileSync, renameSync, unlinkSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { MANIFEST } from "./image-manifest.mjs";

const OUT_DIR = "public/images";
const DATA = "src/data/images.json";
const UA = { "User-Agent": "roman-coin-archive-build/1.0 (static site; image credits)" };
const OK_LICENCE = /^(public domain|pd|cc0|cc by(-sa)? [\d.]+|attribution)/i;
const force = process.argv.includes("--force");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  for (let i = 0; i < 6; i++) {
    const res = await fetch(url, { headers: UA });
    const text = await res.text();
    try { return JSON.parse(text); } catch { await sleep(8000 * (i + 1)); }
  }
  throw new Error(`Wikimedia API kept refusing: ${url}`);
}

const strip = (html = "") => html.replace(/<[^>]+>/g, " ").replace(/\[\d+\]/g, "").replace(/\s+/g, " ").trim();
// "Unknown artist Unknown artist" -> "Unknown artist"
const dedupe = (s) => { const h = s.length / 2; return s.length > 1 && s.slice(0, h).trim() === s.slice(h).trim() ? s.slice(0, h).trim() : s; };

// Re-encode as a 900px-wide JPEG at quality 72 with macOS sips, when available
// (transparent PNGs come out on white). Without sips the Commons file is kept.
const hasSips = (() => { try { execFileSync("sips", ["--help"], { stdio: "ignore" }); return true; } catch { return false; } })();
function optimise(path) {
  if (!hasSips) return;
  const tmp = path + ".tmp.jpg";
  execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "72", "-Z", "900", path, "--out", tmp], { stdio: "ignore" });
  renameSync(tmp, path);
}
const dims = (path) => {
  if (!hasSips) return null;
  const o = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", path]).toString();
  return { width: +o.match(/pixelWidth: (\d+)/)[1], height: +o.match(/pixelHeight: (\d+)/)[1] };
};

mkdirSync(OUT_DIR, { recursive: true });
const existing = existsSync(DATA) ? JSON.parse(readFileSync(DATA, "utf8")) : {};
const out = {};

// Metadata: up to 50 files per API call.
const meta = {};
for (let i = 0; i < MANIFEST.length; i += 40) {
  const chunk = MANIFEST.slice(i, i + 40);
  const titles = chunk.map((m) => "File:" + m.file).join("|");
  const j = await getJson(
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo" +
      "&iiprop=extmetadata|url|size&iiurlwidth=900&titles=" + encodeURIComponent(titles)
  );
  const norm = Object.fromEntries((j.query.normalized || []).map((n) => [n.to, n.from]));
  for (const p of Object.values(j.query.pages)) {
    const asked = (norm[p.title] || p.title).replace(/^File:/, "");
    meta[asked] = p.imageinfo?.[0];
  }
  await sleep(1500);
}

for (const m of MANIFEST) {
  const ii = meta[m.file];
  if (!ii) { console.warn(`✗ ${m.key}: not found on Commons (${m.file})`); continue; }
  const e = ii.extmetadata || {};
  const licence = strip(e.LicenseShortName?.value) || "unknown";
  if (!OK_LICENCE.test(licence) || /\bnc\b|nd\b/i.test(licence)) {
    console.warn(`✗ ${m.key}: licence "${licence}" not allowed for commercial use`);
    continue;
  }
  const url = ii.thumburl || ii.url;
  const local = `${OUT_DIR}/${m.key}.jpg`;
  if (force || !existsSync(local)) {
    const res = await fetch(url, { headers: UA });
    if (!res.ok) { console.warn(`✗ ${m.key}: download failed (${res.status})`); continue; }
    writeFileSync(local, Buffer.from(await res.arrayBuffer()));
    optimise(local);
    await sleep(1200);
  }
  const size = dims(local) || { width: ii.thumbwidth || ii.width, height: ii.thumbheight || ii.height };
  out[m.key] = {
    src: "/" + local.replace(/^public\//, ""),
    width: size.width,
    height: size.height,
    alt: m.alt,
    caption: m.caption || null,
    author: dedupe(strip(e.Artist?.value)).slice(0, 120) || "Unknown",
    licence,
    licenceUrl: e.LicenseUrl?.value || null,
    source: ii.descriptionurl,
    file: m.file,
  };
  console.log(`✓ ${m.key.padEnd(34)} ${licence}`);
}

const missing = MANIFEST.filter((m) => !out[m.key]).map((m) => m.key);
for (const k of missing) if (existing[k]) out[k] = existing[k]; // keep last good copy
writeFileSync(DATA, JSON.stringify(out, null, 2) + "\n");
console.log(`\n${Object.keys(out).length} images recorded in ${DATA}` + (missing.length ? `; ${missing.length} failed` : ""));
