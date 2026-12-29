#!/usr/bin/env node
// Pull live Roman coin listings from the eBay Browse API into src/data/generated/listings.json.
//
// Needs (in .env or the environment):
//   EBAY_CLIENT_ID, EBAY_CLIENT_SECRET   – from developer.ebay.com (Production keyset)
//   EPN_CAMPAIGN_ID                      – from partnernetwork.ebay.com (optional but needed to earn)
//   EBAY_MARKETPLACE                     – EBAY_US (default), EBAY_GB, EBAY_DE
//   EBAY_MAX_PER_QUERY                   – default 600 (API max offset is 10,000)
//
// eBay's API licence requires listing data shown to users to be kept current,
// so run this (and rebuild) on a schedule: see .github/workflows/deploy.yml.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
loadEnv(path.join(root, ".env"));

const CLIENT_ID = process.env.EBAY_CLIENT_ID;
const CLIENT_SECRET = process.env.EBAY_CLIENT_SECRET;
const CAMPAIGN = process.env.EPN_CAMPAIGN_ID || "";
const MARKETPLACE = process.env.EBAY_MARKETPLACE || "EBAY_US";
const MAX_PER_QUERY = Number(process.env.EBAY_MAX_PER_QUERY || 600);
const PAGE = 200; // Browse API max page size
const OUT = path.join(root, "src/data/generated/listings.json");
fs.mkdirSync(path.dirname(OUT), { recursive: true });

const ANCIENT = "4733";
const EXCLUDE = /\b(replica|reproduction|copy|copies|fantasy|novelty|souvenir|museum quality copy|tribute coin|token|medal|pendant|necklace|ring|jewelry|jewellery|keychain|book|catalog|catalogue|poster|print|lego|modern)\b/i;

const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "src/data", f), "utf8"));
const rulers = read("rulers.json");
const coinTypes = read("coinTypes.json");
const denominations = read("denominations.json");

// Each query tags the items it returns with a group, e.g. "ruler:nero".
// `must` = at least one of these strings must appear in the title.
const queries = [
  ...rulers.map((r) => ({ q: r.ebayQuery, group: `ruler:${r.slug}`, must: r.match, not: r.exclude })),
  ...coinTypes.map((t) => ({
    q: t.ebayQuery,
    group: `type:${t.id}`,
    must: t.match,
    also: rulers.find((r) => r.slug === t.ruler)?.match, // and the ruler's name
    not: rulers.find((r) => r.slug === t.ruler)?.exclude,
    minPrice: t.minPrice, // often-faked types: hide implausibly cheap listings
  })),
  ...denominations.map((d) => ({ q: d.ebayQuery, group: `denom:${d.slug}`, must: d.match })),
  { q: "roman coin", group: "general" },
  { q: "roman silver coin", group: "general" },
  { q: "roman gold coin", group: "general" },
  { q: "roman bronze coin", group: "general" },
  { q: "roman republic denarius", group: "general:republic" },
  { q: "uncleaned roman coins", group: "general:uncleaned" },
  { q: "ngc roman coin", group: "general:certified" },
];

async function main() {
  if (!CLIENT_ID || !CLIENT_SECRET) {
    console.warn("⚠ EBAY_CLIENT_ID / EBAY_CLIENT_SECRET not set: keeping existing listings. See README → eBay setup.");
    return;
  }
  if (!CAMPAIGN) console.warn("⚠ EPN_CAMPAIGN_ID not set: item links will not earn commission.");

  const token = await getToken();
  const byId = new Map();

  for (const query of queries) {
    let got = 0;
    for (let offset = 0; offset < MAX_PER_QUERY; offset += PAGE) {
      const res = await search(token, query.q, offset);
      const items = res.itemSummaries || [];
      for (const it of items) {
        const item = normalise(it);
        if (!item || !keep(item, query)) continue;
        const prev = byId.get(item.id);
        if (prev) {
          if (!prev.groups.includes(query.group)) prev.groups.push(query.group);
        } else {
          item.groups = [query.group];
          byId.set(item.id, item);
        }
        got++;
      }
      if (!res.next || items.length < PAGE) break;
      await sleep(250);
    }
    console.log(`${query.group.padEnd(28)} "${query.q}" → ${got}`);
  }

  // Items found by a general query get the ruler/denomination groups their titles match.
  for (const item of byId.values()) {
    const t = item.title.toLowerCase();
    for (const r of rulers) {
      const g = `ruler:${r.slug}`;
      if (!item.groups.includes(g) && r.match.some((m) => hasWord(t, m)) && !(r.exclude || []).some((m) => hasWord(t, m))) item.groups.push(g);
    }
    for (const d of denominations) {
      const g = `denom:${d.slug}`;
      if (!item.groups.includes(g) && d.match.some((m) => hasWord(t, m))) item.groups.push(g);
    }
  }

  const items = [...byId.values()].sort((a, b) => b.price - a.price);
  const out = { fetchedAt: new Date().toISOString(), marketplace: MARKETPLACE, count: items.length, items };
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log(`\nSaved ${items.length} unique listings → ${path.relative(root, OUT)}`);
}

function hasWord(text, term) {
  return new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text);
}

function keep(item, query) {
  if (EXCLUDE.test(item.title)) return false;
  const t = item.title.toLowerCase();
  if (query.must && !query.must.some((m) => hasWord(t, m))) return false;
  if (query.also && !query.also.some((m) => hasWord(t, m))) return false;
  // Same-name people (Nero Claudius Drusus, Claudius II, Trajan Decius, ...)
  if (query.not && query.not.some((m) => hasWord(t, m))) return false;
  if (query.minPrice && item.price < query.minPrice) return false;
  return true;
}

function normalise(it) {
  const price = it.price || it.currentBidPrice;
  if (!price || !it.itemWebUrl) return null;
  return {
    id: it.itemId,
    title: it.title,
    price: Number(price.value),
    currency: price.currency,
    bid: it.currentBidPrice ? Number(it.currentBidPrice.value) : null,
    bids: it.bidCount ?? null,
    options: it.buyingOptions || [],
    image: it.image?.imageUrl || it.thumbnailImages?.[0]?.imageUrl || null,
    url: it.itemWebUrl,
    affiliateUrl: it.itemAffiliateWebUrl || null,
    condition: it.condition || null,
    feedbackPct: it.seller?.feedbackPercentage ? Number(it.seller.feedbackPercentage) : null,
    feedbackScore: it.seller?.feedbackScore ?? null,
    country: it.itemLocation?.country || null,
    endDate: it.itemEndDate || null,
  };
}

async function getToken() {
  const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: "Basic " + Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString("base64"),
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      scope: "https://api.ebay.com/oauth/api_scope",
    }),
  });
  if (!res.ok) throw new Error(`eBay token request failed: ${res.status} ${await res.text()}`);
  return (await res.json()).access_token;
}

async function search(token, q, offset) {
  const p = new URLSearchParams({ q, category_ids: ANCIENT, limit: String(PAGE), offset: String(offset) });
  const headers = {
    Authorization: `Bearer ${token}`,
    "X-EBAY-C-MARKETPLACE-ID": MARKETPLACE,
  };
  // With this header eBay returns itemAffiliateWebUrl already tagged with the campaign.
  if (CAMPAIGN) headers["X-EBAY-C-ENDUSERCTX"] = `affiliateCampaignId=${CAMPAIGN}`;

  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`https://api.ebay.com/buy/browse/v1/item_summary/search?${p}`, { headers });
    if (res.ok) return res.json();
    if (res.status === 429 || res.status >= 500) { await sleep(2000 * (attempt + 1)); continue; }
    throw new Error(`Search "${q}" failed: ${res.status} ${await res.text()}`);
  }
  throw new Error(`Search "${q}" kept failing`);
}

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

main().catch((e) => { console.error(e.message); process.exit(1); });
