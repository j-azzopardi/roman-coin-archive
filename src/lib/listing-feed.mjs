// Compact listing records for the in-page browser (filter, sort, "show more").
// Each group's full set is written to /listings/<group>.json at build time
// (src/pages/listings/[group].json.js); the Listings component loads it.

import { listings, listingsFor, rulerMap } from "./data.mjs";
import { itemUrl } from "./ebay.mjs";

// Placeholder the browser swaps for the page's EPN customid.
export const CID = "CIDX";

/** "ruler:nero" -> "ruler--nero" (safe file name). */
export const groupFile = (group) => group.replace(/:/g, "--");

/** Every group that has listings, plus parent groups ("general"). */
export function allGroups() {
  const set = new Set(listings.items.length ? ["all"] : []);
  for (const it of listings.items) for (const g of it.groups) {
    set.add(g);
    set.add(g.split(":")[0] === "general" ? "general" : g);
  }
  return [...set];
}

const has = (t, re) => re.test(t);

/** Metal read from the title. Gold first: "gold aureus" lots are gold. */
export function metalOf(title) {
  const t = title.toLowerCase();
  if (has(t, /\b(gold|aureus|aurei|solidus|solidi|tremissis|semissis|av)\b/)) return "gold";
  if (has(t, /\b(silver|denarius|denarii|quinarius|antoninianus|siliqua|siliquae|argenteus|drachm|didrachm|tetradrachm|cistophorus|ar)\b/)) return "silver";
  if (has(t, /\b(bronze|copper|billon|brass|orichalcum|sestertius|sestertii|dupondius|follis|folles|centenionalis|nummus|ae|ae\d|ae\s?\d)\b/)) return "bronze";
  return "";
}

const DENOMS = [
  ["aureus", /\baure(us|i)\b/],
  ["solidus", /\bsolid(us|i)\b/],
  ["denarius", /\bdenari(us|i)\b/],
  ["quinarius", /\bquinari(us|i)\b/],
  ["antoninianus", /\bantoninian(us|i)\b/],
  ["siliqua", /\bsiliqu(a|ae)\b/],
  ["sestertius", /\bsesterti(us|i)\b/],
  ["dupondius", /\bdupondi(us|i)\b/],
  ["as", /\b(ae|bronze|copper|republic|republican)\s+as\b|\bas\s+(ric|rrc|crawford)\b/],
  ["follis", /\bfoll(is|es)\b/],
  ["tetradrachm", /\btetradrachm/],
  ["lot", /\b(lot|lots|uncleaned|bulk|group of)\b/],
];
/** Coin type read from the title (first match). */
export function denomOf(title) {
  const t = title.toLowerCase();
  for (const [name, re] of DENOMS) if (re.test(t)) return name;
  return "";
}

/** One listing as a short array-free object, with the page customid as a placeholder. */
export function compact(it) {
  return {
    n: it.id.split("|")[1] || it.id,
    t: it.title,
    p: it.price,
    c: it.currency,
    m: (it.image || "").replace(IMG, ""),
    a: it.options.includes("AUCTION") ? 1 : 0,
    o: it.options.includes("BEST_OFFER") ? 1 : 0,
    b: it.bids ?? 0,
    e: it.endDate || "",
    g: /\b(ngc|pcgs|anacs|graded)\b/i.test(it.title) || it.condition === "Graded" ? 1 : 0,
    f: it.feedbackPct ?? null,
    fs: it.feedbackScore ?? 0,
    k: it.country || "",
    mt: metalOf(it.title),
    d: denomOf(it.title),
    r: it.groups.filter((g) => g.startsWith("ruler:")).map((g) => g.slice(6)).filter((s) => rulerMap[s]),
  };
}

export function feedFor(group) {
  return listingsFor(group, { limit: 0 }).map(compact);
}

const IMG = "https://i.ebayimg.com/images/g/";
/** Shared parts the browser rebuilds each record's links from. */
export const feedTemplate = () => ({
  img: IMG,
  // Affiliate item link; ITEMX is the item number, CIDX the page customid.
  url: itemUrl({ url: "https://www.ebay.com/itm/ITEMX" }, CID),
});
