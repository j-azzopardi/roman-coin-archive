// eBay Partner Network (EPN) link building.
// Every outbound eBay link on the site goes through these helpers, so the
// affiliate campaign ID and per-page tracking (customid) are always applied.

import { EBAY, MARKETPLACES } from "../config.mjs";

// eBay category IDs (verified on ebay.com, Dec 2026)
export const EBAY_CATEGORIES = {
  ancient: "4733",          // Coins: Ancient
  romanImperial: "4734",    // Roman: Imperial (27 BC–476 AD)
  romanProvincial: "4735",  // Roman: Provincial (100–400 AD)
};

function market() {
  return MARKETPLACES[EBAY.marketplace] || MARKETPLACES.EBAY_US;
}

// customid lets you see in EPN reports which page/block earned the click.
// EPN allows up to 256 chars of letters, numbers, - _ . only.
export function customId(...parts) {
  return parts
    .filter(Boolean)
    .join(".")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .slice(0, 256);
}

function trackingParams(cid) {
  const m = market();
  const p = new URLSearchParams();
  if (!EBAY.campaignId) return p; // no campaign yet: plain link, no tracking
  p.set("mkcid", "1");
  p.set("mkrid", m.rotationId);
  p.set("siteid", m.siteId);
  p.set("campid", EBAY.campaignId);
  if (cid) p.set("customid", cid);
  p.set("toolid", "10001");
  p.set("mkevt", "1");
  return p;
}

/** Affiliate link to an eBay search results page. */
export function searchUrl({ query, category = EBAY_CATEGORIES.ancient, cid, sort } = {}) {
  const m = market();
  const p = new URLSearchParams();
  p.set("_nkw", query);
  if (category) p.set("_sacat", category);
  if (sort === "price-desc") p.set("_sop", "16");
  if (sort === "newly-listed") p.set("_sop", "10");
  if (sort === "ending-soonest") p.set("_sop", "1");
  for (const [k, v] of trackingParams(cid)) p.set(k, v);
  return `https://${m.domain}/sch/i.html?${p.toString()}`;
}

/** Affiliate link to one eBay item. Prefers the link eBay's API already tagged. */
export function itemUrl(item, cid) {
  if (item.affiliateUrl && EBAY.campaignId) {
    // Browse API affiliate URLs already carry the campaign; add the page customid.
    try {
      const u = new URL(item.affiliateUrl);
      if (cid) u.searchParams.set("customid", cid);
      return u.toString();
    } catch { /* fall through */ }
  }
  const u = new URL(item.url);
  for (const [k, v] of trackingParams(cid)) u.searchParams.set(k, v);
  return u.toString();
}

export const hasCampaign = () => Boolean(EBAY.campaignId);
