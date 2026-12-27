// Site-wide settings. Secrets and IDs come from environment variables (.env),
// so nothing sensitive lives in the repository.

export const SITE = {
  name: "Roman Coin Archive",
  shortName: "RCA",
  tagline: "Every Roman coin worth knowing: sourced history, live market prices and where to buy.",
  url: process.env.SITE_URL || "https://www.example.com",
  locale: "en",
};

// eBay Partner Network (EPN). Get the campaign ID from
// https://partnernetwork.ebay.com → Campaigns. Without it, links still work
// but earn nothing.
export const EBAY = {
  // Public: it appears in every affiliate link, so it is safe to commit.
  campaignId: process.env.EPN_CAMPAIGN_ID || "5339294768",
  marketplace: process.env.EBAY_MARKETPLACE || "EBAY_US",
};

// Per-marketplace data for EPN tracking links.
// rotationId is eBay's fixed ID for each site; siteId is the legacy site number.
export const MARKETPLACES = {
  EBAY_US: { domain: "www.ebay.com", rotationId: "711-53200-19255-0", siteId: "0", currency: "USD" },
  EBAY_GB: { domain: "www.ebay.co.uk", rotationId: "710-53481-19255-0", siteId: "3", currency: "GBP" },
  EBAY_DE: { domain: "www.ebay.de", rotationId: "707-53477-19255-0", siteId: "77", currency: "EUR" },
};
