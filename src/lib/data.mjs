import sources from "../data/sources.json";
import rulers from "../data/rulers.json";
import dynasties from "../data/dynasties.json";
import denominations from "../data/denominations.json";
import coinTypes from "../data/coinTypes.json";
import listings from "../data/listings.json";

export { sources, rulers, dynasties, denominations, coinTypes, listings };

export const sourceMap = Object.fromEntries(sources.map((s) => [s.id, s]));
export const rulerMap = Object.fromEntries(rulers.map((r) => [r.slug, r]));
export const dynastyMap = Object.fromEntries(dynasties.map((d) => [d.slug, d]));
export const denomMap = Object.fromEntries(denominations.map((d) => [d.slug, d]));

export const rulersChrono = [...rulers].sort((a, b) => a.from - b.from);
export const twelveCaesars = rulers
  .filter((r) => r.twelveCaesars)
  .sort((a, b) => a.twelveCaesars - b.twelveCaesars);

export const typesForRuler = (slug) => coinTypes.filter((t) => t.ruler === slug);
export const typesForDenom = (slug) => coinTypes.filter((t) => t.denomination === slug);
export const rulersForDynasty = (slug) => rulersChrono.filter((r) => r.dynasty === slug);
export const typeUrl = (t) => `/roman/${t.ruler}/${t.slug}/`;
export const rulerUrl = (r) => `/roman/${r.slug ?? r}/`;

/** Listings in a group ("ruler:nero", "type:rrc-508-3", "denom:aureus", "general"). */
export function listingsFor(group, { limit = 24, sort = "price-desc" } = {}) {
  let items = listings.items.filter((i) =>
    i.groups.some((g) => g === group || g.startsWith(group + ":")),
  );
  if (sort === "price-asc") items = [...items].sort((a, b) => a.price - b.price);
  if (sort === "ending") items = items.filter((i) => i.endDate).sort((a, b) => a.endDate.localeCompare(b.endDate));
  return limit ? items.slice(0, limit) : items;
}

/** Asking-price statistics for a set of listings (one currency only). */
export function priceStats(items) {
  if (!items.length) return null;
  const currency = mode(items.map((i) => i.currency));
  const prices = items.filter((i) => i.currency === currency).map((i) => i.price).sort((a, b) => a - b);
  if (prices.length < 3) return null; // too few to call it a range
  const q = (p) => prices[Math.min(prices.length - 1, Math.floor(p * (prices.length - 1)))];
  return { currency, count: prices.length, min: prices[0], p25: q(0.25), median: q(0.5), p75: q(0.75), max: prices.at(-1) };
}

function mode(arr) {
  const c = {};
  for (const x of arr) c[x] = (c[x] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
}

export function fmtYear(y) {
  if (y == null) return "—";
  return y < 0 ? `${-y} BC` : `AD ${y}`;
}

export function fmtReign(r) {
  if (r.from === r.to) return r.from < 0 ? `${-r.from} BC` : `AD ${r.from}`;
  if (r.from < 0 && r.to < 0) return `${-r.from}–${-r.to} BC`;
  if (r.from < 0) return `${-r.from} BC – AD ${r.to}`;
  return `AD ${r.from}–${r.to}`;
}

export function fmtMoney(value, currency = "USD") {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency,
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value);
}

export const stats = {
  rulers: rulers.length,
  types: coinTypes.length,
  sources: sources.length,
  listings: listings.items.length,
};

import images from "../data/images.json";
export { images };
/** Credited image record from src/data/images.json, or null. */
export const img = (key) => images[key] ?? null;
/** Image key for a ruler, coin type, denomination or dynasty, falling back sensibly. */
export const imgKeyForType = (t) => (images[`type-${t.slug}`] ? `type-${t.slug}` : `ruler-${t.ruler}`);
