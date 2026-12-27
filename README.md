# Roman Coin Archive

A sourced guide to Roman coins that earns money through eBay Partner Network
(EPN) affiliate links. Static site built with [Astro](https://astro.build);
listings are pulled from the eBay Browse API and refreshed every 6 hours.

Design notes: [docs/data-model.md](docs/data-model.md).

## Run it

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # checks data, then builds to dist/
```

## How it makes money

Every link to eBay goes through `src/lib/ebay.mjs`, which adds the EPN
tracking parameters (`campid`, `mkrid`, `customid`…). `customid` records the
page and block that sent the click (for example `ruler-nero.item`), so EPN
reports show which pages earn.

Link types on the site:

- **Live listing cards** (`src/components/Listings.astro`) on the home, Roman hub,
  emperor, coin type, denomination and for-sale pages
- **Search links** ("See all on eBay", shop by metal, by emperor, by budget)
- **Tables** on the value and Twelve Caesars pages

All affiliate links carry `rel="sponsored nofollow"`, and the required
disclosure appears in the footer, under every listing block and on
`/affiliate-disclosure/`.

## Setup checklist

1. **eBay Partner Network**: finish signing up at <https://partnernetwork.ebay.com>,
   create a campaign and copy its **campaign ID** (10 digits).
2. **eBay developer keys**: sign in at <https://developer.ebay.com>, create an
   application and copy the **Production** App ID (client ID) and Cert ID
   (client secret). eBay may ask you to apply for production access to the
   Buy APIs (Browse API) before the keys return results.
3. Copy `.env.example` to `.env` and fill in `SITE_URL`, `EPN_CAMPAIGN_ID`,
   `EBAY_CLIENT_ID` and `EBAY_CLIENT_SECRET`.
4. Pull listings and build:

   ```bash
   npm run refresh    # fetch:ebay + build
   ```

   The importer runs about 40 searches (each emperor, coin type and
   denomination, plus general Roman coin searches), up to
   `EBAY_MAX_PER_QUERY` results each, drops replicas and jewellery, removes
   duplicates and tags each listing with the pages it belongs to.

## Deploy (Cloudflare Pages + GitHub Actions)

`.github/workflows/deploy.yml` fetches listings, builds and deploys on every
push to `main` and every 6 hours. eBay's API licence requires listing data
shown to users to be kept current, which is why it runs on a schedule.

In the GitHub repo settings add:

- **Secrets**: `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET`, `EPN_CAMPAIGN_ID`,
  `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
- **Variables**: `SITE_URL` (e.g. `https://www.yourdomain.com`),
  optionally `EBAY_MARKETPLACE`

Then create a Cloudflare Pages project called `roman-coin-archive` and point
your domain at it. After the first deploy, submit
`https://yourdomain/sitemap-index.xml` in Google Search Console.

## Adding content

Data lives in `src/data/*.json`:

| File | What |
|---|---|
| `rulers.json` | Emperors and other issuers. `ebayQuery` and `match` drive listings |
| `coinTypes.json` | Documented coin types: one page each |
| `denominations.json` | Aureus, denarius, … |
| `dynasties.json` | Dynasty pages |
| `sources.json` | Every source cited |

**Accuracy rule:** every record must cite sources from `sources.json`, and
every coin type needs a catalogue reference. `npm run check:data` (run
automatically before each build) fails the build if anything is missing.
Leave a field `null` rather than guessing.

## SEO

- One page per emperor, coin type, denomination and dynasty, plus hub,
  value, for-sale and guide pages aimed at the main search terms
  ("roman coins", "roman coins value", "roman coins for sale",
  "caesar coin", "nero coin", "eid mar coin"…)
- Unique titles (≤ 65 chars) and descriptions (≤ 155 chars), canonical URLs,
  Open Graph tags
- JSON-LD: `BreadcrumbList` on every page, `FAQPage`, `HowTo`, `ItemList`,
  `Person`, `CreativeWork`, `WebSite`
- `sitemap-index.xml` and `robots.txt` generated at build time
- Static HTML and no client-side frameworks, so pages load fast

## Images

Every image comes from Wikimedia Commons, under public-domain or Creative
Commons licences that allow commercial use. `scripts/image-manifest.mjs` lists
which file illustrates which page; `npm run fetch:images` downloads them to
`public/images/`, compresses them (macOS `sips`) and writes the author, licence
and source link of each to `src/data/images.json`. Pages print that credit
under each large image, and `/image-credits/` lists them all. To add or change
an image, edit the manifest and run the script again (`--force` re-downloads).
