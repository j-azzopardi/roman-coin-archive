# Roman Coin Archive — data model, URLs and templates

Draft, 2026-12-27. Status: for review.

Modelled on helmetarchive.com: one sourced page per item, many indexable
groupings of the same items, affiliate links to buy, and an event loop
(there: race weekends; here: auction results and hoard finds).

Demand findings that shaped this (Keyword Planner, worldwide, Dec 2025–Nov 2026):

| Keyword | Monthly searches | Page that targets it |
|---|---|---|
| roman coins | 10K–100K | `/roman/` hub |
| ancient roman coins | 1K–10K | `/roman/` hub |
| roman coins for sale | 1K–10K | `/roman/for-sale/` |
| roman coins value | 1K–10K | `/roman/value/` |
| caesar coin, julius caesar coin | 1K–10K each | `/roman/julius-caesar/` |
| nero coin | 1K–10K | `/roman/nero/` |
| julius caesar denarius, caesar denarius | 100–1K | coin type pages |
| eid mar coin | 100–1K | `/roman/brutus/eid-mar-denarius/` |

Takeaway: category, ruler and buyer pages carry the traffic. Individual coin
type pages are the long tail and the trust layer, not the main traffic source.

---

## 1. Principles

1. **The accuracy rule.** Every factual field must trace to a `Source`. A
   field we cannot source is `null` and is not shown (or shown as "—").
   `null` means "not confirmed yet", never "none".
2. **Prices are derived, never typed.** Price guides are computed at build
   time from `Sale` records. Nobody hand-enters "worth $200–$600".
3. **Type vs specimen.** A *coin type* is the design (what the catalogues
   number: RIC I 60). A *specimen* is one physical coin with a weight, grade
   and provenance. Pages are about types; sales and photos attach to specimens.
4. **Expandable.** Everything sits under `/roman/` and every record has a
   `culture` field, so Greek, Byzantine and medieval coins can be added later
   with the same model.
5. **Data lives in git as YAML** (one file per entity), so every change is a
   reviewable diff. Sales are bulk data, stored as JSON Lines per auction house.

---

## 2. Entities

```
Dynasty 1─* Ruler 1─* CoinType *─1 Denomination
                         │  *─1 Mint
                         │
                         1─* Specimen 1─* Sale *─1 AuctionHouse
                         │      └─* Image
                         *─* Theme
Hoard *─* CoinType        Source  ← referenced by everything
Article *─* (Ruler | CoinType | Sale | Hoard)
```

| Entity | One page each? | What it is |
|---|---|---|
| `Ruler` | yes | Emperor, empress, Caesar, usurper, or Republican moneyer/imperator (Brutus) |
| `Dynasty` | yes | Julio-Claudian, Flavian, Severan… |
| `CoinType` | yes | A catalogued design. The core page, like a helmet |
| `Specimen` | no (section on type page) | One physical coin |
| `Sale` | no (rows on type, ruler, records pages) | One auction result |
| `Denomination` | yes | Aureus, denarius, sestertius… |
| `Mint` | yes | Rome, Lugdunum, Antioch… |
| `Theme` | yes | Propaganda, military victories, architecture, deities… |
| `Hoard` | yes | A find: name, place, date, count |
| `AuctionHouse` | yes | CNG, Heritage, NAC, Leu, Roma, Künker… |
| `Source` | listed on `/sources/` | Book, catalogue, museum record, sale catalogue, article |
| `Image` | no | A photo with licence and credit |
| `Article` | yes | News (record sales, hoard finds) and guides |

---

## 3. Schema (TypeScript / Zod, for Astro content collections)

```ts
import { z } from "zod";

// ---------- shared ----------
const Slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const SourceRef = z.string();                 // Source.id
const Sourced = <T extends z.ZodTypeAny>(t: T) =>
  z.object({ value: t, sources: z.array(SourceRef).min(1) }).nullable();
//  Any field wrapped in Sourced() must cite ≥1 source or be null.

const YearRange = z.object({
  from: z.number().int(),                     // negative = BC  (-44 = 44 BC)
  to: z.number().int(),
  circa: z.boolean().default(false),
});

const Culture = z.enum(["roman-republic", "roman-imperial", "roman-provincial",
                        "greek", "byzantine", "medieval"]);   // later cultures reserved

// ---------- Source ----------
export const Source = z.object({
  id: z.string(),                             // "crawford-1974", "ocre-ric-1-nero-60"
  kind: z.enum(["catalogue", "book", "museum-record", "sale-catalogue",
                "article", "database", "wikipedia"]),
  title: z.string(),
  author: z.string().nullable(),
  publisher: z.string().nullable(),
  year: z.number().int().nullable(),
  url: z.string().url().nullable(),
  accessed: z.string().date().nullable(),
});

// ---------- Image ----------
export const Image = z.object({
  src: z.string(),                            // stored locally after licence check
  side: z.enum(["obverse", "reverse", "both"]),
  licence: z.enum(["CC0", "PD", "CC-BY", "CC-BY-SA", "written-permission"]),
  // NC and ND licences are refused: the site carries affiliate links.
  credit: z.string(),                         // "Classical Numismatic Group, Inc."
  creditUrl: z.string().url(),
  originUrl: z.string().url(),                // Wikimedia / museum page
  kind: z.enum(["photo", "illustration"]),    // illustration = our own line drawing
});

// ---------- Dynasty ----------
export const Dynasty = z.object({
  slug: Slug,
  name: z.string(),                           // "Julio-Claudian"
  years: YearRange,
  summary: z.string(),
  sources: z.array(SourceRef).min(1),
});

// ---------- Ruler ----------
export const Ruler = z.object({
  slug: Slug,                                 // "julius-caesar", "nero", "brutus"
  name: z.string(),                           // "Nero"
  fullName: Sourced(z.string()),              // "Nero Claudius Caesar Augustus Germanicus"
  culture: Culture,
  role: z.enum(["emperor", "empress", "caesar", "usurper", "moneyer", "imperator"]),
  dynasty: Slug.nullable(),
  reign: Sourced(YearRange),
  predecessor: Slug.nullable(),
  successor: Slug.nullable(),
  twelveCaesarsOrder: z.number().int().min(1).max(12).nullable(),
  coinLegendNames: z.array(z.string()),       // "NERO CLAVD CAESAR AVG GER" — helps ID searches
  bio: z.string(),                            // short, sourced in prose
  portrait: Image.nullable(),
  sources: z.array(SourceRef).min(1),
});

// ---------- Denomination ----------
export const Denomination = z.object({
  slug: Slug,                                 // "denarius"
  name: z.string(),
  metal: z.enum(["gold", "silver", "billon", "orichalcum", "bronze", "copper"]),
  typicalWeightG: Sourced(z.object({ min: z.number(), max: z.number() })),
  typicalDiameterMm: Sourced(z.object({ min: z.number(), max: z.number() })),
  inUse: Sourced(YearRange),
  valueRelations: z.string().nullable(),      // "25 denarii = 1 aureus"
  summary: z.string(),
});

// ---------- Mint ----------
export const Mint = z.object({
  slug: Slug,                                 // "lugdunum"
  ancientName: z.string(),
  modernName: z.string().nullable(),          // "Lyon"
  country: z.string().nullable(),
  coords: z.object({ lat: z.number(), lon: z.number() }).nullable(),
  mintMarks: z.array(z.string()),             // "LVG", "PLG"
  active: Sourced(YearRange),
  nomismaUri: z.string().url().nullable(),    // http://nomisma.org/id/lugdunum
  military: z.boolean().default(false),       // travelling mints, e.g. Brutus
});

// ---------- Theme ----------
export const Theme = z.object({
  slug: Slug,                                 // "assassination", "military-victory", "architecture"
  name: z.string(),
  summary: z.string(),
});

// ---------- CoinType (the core page) ----------
const Side = z.object({
  legend: Sourced(z.string()),                // "EID MAR"
  legendExpanded: Sourced(z.string()),        // "EIDibus MARtiis"
  translation: Sourced(z.string()),           // "On the Ides of March"
  description: Sourced(z.string()),           // "Pileus between two daggers"
});

const CatalogueRef = z.object({
  catalogue: z.enum(["RIC", "RRC", "RSC", "RCV", "BMCRE", "BMCRR", "Cohen",
                     "Calicó", "RPC", "Sydenham"]),
  volume: z.string().nullable(),              // "I", "II.1"
  number: z.string(),                         // "508/3", "60"
  url: z.string().url().nullable(),           // OCRE / CRRO / RPC Online
  source: SourceRef,
});

export const CoinType = z.object({
  id: z.string(),                             // stable: "rrc-508-3"
  slug: Slug,                                 // "eid-mar-denarius"
  culture: Culture,
  title: z.string(),                          // "Brutus EID MAR denarius"
  popularName: z.string().nullable(),         // "Ides of March coin"
  aliases: z.array(z.string()),               // search variants for on-site search
  issuers: z.array(Slug).min(1),              // Ruler slugs; [0] = URL owner
  portraitOf: z.array(Slug),                  // may differ from issuer
  date: Sourced(YearRange),
  denomination: Slug,
  mint: Slug.nullable(),
  obverse: Side,
  reverse: Side,
  references: z.array(CatalogueRef).min(1),   // the type must be catalogued
  nomismaTypeUri: z.string().url().nullable(),
  rarity: z.object({
    catalogueRarity: Sourced(z.string()),     // RIC "R2", RRC rarity note
    knownSpecimens: Sourced(z.number().int()),// only when a source counts them
  }),
  themes: z.array(Slug),
  tags: z.array(z.enum(["famous", "twelve-caesars", "propaganda", "portrait",
                        "architecture", "commemorative", "damnatio-memoriae",
                        "first-issue", "rare", "affordable"])),
  story: z.string(),                          // markdown, inline [cite:source-id]
  significance: z.string().nullable(),        // why collectors care
  fakes: z.object({
    risk: z.enum(["low", "medium", "high", "very-high"]).nullable(),
    commonForgeries: z.string().nullable(),   // markdown, sourced
    tells: z.array(Sourced(z.string())),
  }),
  related: z.array(z.string()),               // other CoinType ids
  heroImage: Image.nullable(),
  sources: z.array(SourceRef).min(1),
  added: z.string().date(),
  updated: z.string().date(),
});

// ---------- Specimen ----------
export const Specimen = z.object({
  id: z.string(),                             // "rrc-508-3--cng-feature-129-lot-412"
  coinType: z.string(),                       // CoinType.id
  weightG: z.number().nullable(),
  diameterMm: z.number().nullable(),
  dieAxis: z.number().int().min(1).max(12).nullable(),
  grade: z.object({
    scheme: z.enum(["NGC-ancients", "descriptive"]),
    text: z.string(),                         // "Ch VF, Strike 5/5, Surface 4/5" or "Good VF"
    bucket: z.enum(["poor", "fine", "vf", "ef", "ms"]).nullable(), // for price bands
  }).nullable(),
  certification: z.object({
    service: z.enum(["NGC", "PCGS"]),
    certNumber: z.string(),
  }).nullable(),
  holder: z.object({                          // where it is now, if public
    kind: z.enum(["museum", "private", "unknown"]),
    name: z.string().nullable(),              // "Fitzwilliam Museum"
    accession: z.string().nullable(),         // "CM.1474-1963"
    url: z.string().url().nullable(),
  }),
  provenance: z.array(z.object({              // oldest first
    who: z.string(),                          // collection or sale
    when: z.string().nullable(),              // "1958", "2008-10"
    sale: z.string().nullable(),              // Sale.id when it was a sale
    source: SourceRef,
  })),
  provenanceFlag: z.enum(["documented-pre-1970", "documented", "thin", "disputed",
                          "repatriated"]).nullable(),
  images: z.array(Image),
});

// ---------- AuctionHouse ----------
export const AuctionHouse = z.object({
  slug: Slug,                                 // "cng", "heritage", "nac", "leu", "roma"
  name: z.string(),
  country: z.string(),
  url: z.string().url(),
  archiveUrlTemplate: z.string().nullable(),  // link pattern for lot pages
  affiliate: z.object({ program: z.string(), param: z.string() }).nullable(),
});

// ---------- Sale (JSON Lines: data/sales/<house>.jsonl) ----------
export const Sale = z.object({
  id: z.string(),                             // "cng-feature-129-412"
  house: Slug,
  saleName: z.string(),                       // "Feature Auction 129"
  date: z.string().date(),
  lot: z.string(),
  url: z.string().url(),
  specimen: z.string(),                       // Specimen.id
  currency: z.enum(["USD", "EUR", "GBP", "CHF"]),
  estimateLow: z.number().nullable(),
  estimateHigh: z.number().nullable(),
  hammer: z.number().nullable(),
  buyersPremiumPct: z.number().nullable(),
  totalRealised: z.number().nullable(),       // hammer + premium, as published
  usd: z.number().nullable(),                 // normalised at ECB rate on sale date
  eur: z.number().nullable(),
  unsold: z.boolean().default(false),
});

// ---------- Hoard ----------
export const Hoard = z.object({
  slug: Slug,                                 // "sardinia-2025"
  name: z.string(),
  foundDate: Sourced(z.string()),
  place: Sourced(z.string()),
  coords: z.object({ lat: z.number(), lon: z.number() }).nullable(),
  coinCount: Sourced(z.number().int()),
  coinTypes: z.array(z.string()),             // CoinType ids, when published
  heldBy: z.string().nullable(),              // museum
  summary: z.string(),
  sources: z.array(SourceRef).min(1),
});

// ---------- Article ----------
export const Article = z.object({
  slug: Slug,
  kind: z.enum(["news", "guide", "record"]),
  title: z.string(),
  published: z.string().date(),
  updated: z.string().date(),
  about: z.object({
    rulers: z.array(Slug), coinTypes: z.array(z.string()),
    sales: z.array(z.string()), hoards: z.array(Slug),
  }),
  sources: z.array(SourceRef).min(1),
});
```

### Derived at build time (never stored by hand)

| Derived value | From | Used on |
|---|---|---|
| `priceGuide[coinType][gradeBucket]` = median, low, high, n, last 5 years | `Sale` × `Specimen.grade.bucket` | Type page, ruler page, `/roman/value/` |
| Record price per type / ruler / denomination | `Sale.usd` max | Records page, type page badge |
| "Cheapest way to own a {ruler} coin" | lowest median across that ruler's types | Ruler page, for-sale page |
| Sales count, last sale date | `Sale` | Freshness signals, "recently sold" lists |
| Twelve Caesars set cost (budget / mid / premium) | cheapest type per ruler × bucket | `/roman/twelve-caesars/` |

Rule: a price band is shown only when `n ≥ 3` sales. Below that, list the
individual sales instead of a range.

---

## 4. URL structure

Everything under `/roman/` so `/greek/` and `/byzantine/` can follow.
Trailing slashes, lower-case, no IDs in URLs except catalogue numbers for
disambiguation.

| URL | Page | Target search |
|---|---|---|
| `/` | Site home | brand |
| `/roman/` | Roman coins hub | roman coins, ancient roman coins |
| `/roman/value/` | Price guide hub | roman coins value, how much are roman coins worth |
| `/roman/for-sale/` | Where to buy, live listings by ruler | roman coins for sale |
| `/roman/emperors/` | All rulers, timeline | roman emperors coins, list of roman coins |
| `/roman/{ruler}/` | Ruler hub | caesar coin, nero coin |
| `/roman/{ruler}/{type-slug}/` | Coin type | julius caesar denarius, eid mar coin |
| `/roman/{ruler}/value/` | Ruler price guide | nero coin value, julius caesar coin value |
| `/roman/twelve-caesars/` | The set | twelve caesars coins |
| `/roman/dynasties/{dynasty}/` | Dynasty hub | julio-claudian coins |
| `/roman/denominations/` + `/{denom}/` | Denomination | denarius, aureus, sestertius |
| `/roman/mints/` + `/{mint}/` | Mint | lugdunum mint |
| `/roman/themes/{theme}/` | Theme | roman architecture coins |
| `/roman/fakes/` + `/{topic}/` | Fake detection guides | how to spot fake roman coins |
| `/roman/guides/{slug}/` | How-tos | how to clean roman coins, reading roman coins |
| `/roman/records/` | Highest prices ever | most expensive roman coin |
| `/roman/sales/{yyyy}/{mm}/` | Monthly auction round-up | (freshness; the "race weekend") |
| `/roman/hoards/` + `/{hoard}/` | Finds | roman coin hoard found |
| `/news/{slug}/` | News | diver finds roman coins sardinia |
| `/auction-houses/{house}/` | House profile + its results | cng auction results |
| `/search/` | Filter everything | — |
| `/sources/`, `/credits/`, `/about/`, `/submit/` | Trust pages | — |

Type slug pattern: `{denomination}-{short-descriptor}` with the catalogue
number appended only when two types would otherwise collide:

- `/roman/brutus/eid-mar-denarius/`
- `/roman/julius-caesar/elephant-denarius/`
- `/roman/nero/denarius-salus-ric-i-60/` vs `/roman/nero/denarius-salus-ric-i-59/`

The owning ruler is `issuers[0]`. Coins of a ruler struck by another
(a Caesar portrait on Augustus' coins) are listed on both ruler hubs but
live at one URL.

Languages later: `/it/`, `/es/`, `/de/`. Italy and Germany are large Roman
coin markets; translate rulers and guides first.

---

## 5. Page templates

Each template lists its sections top to bottom. **[$]** marks a money block.

### 5.1 Coin type — `/roman/{ruler}/{type}/`  (the "helmet page")
1. Breadcrumb: Roman › Ruler › Type
2. Title (`title`), popular name, date, denomination, mint
3. Hero image: obverse + reverse, credit under each
4. **Quick facts** table: issuer, date, mint, metal, weight range (from
   specimens), references (linked to OCRE/CRRO), rarity, fake risk
5. **Legends**: obverse and reverse, as struck → expanded → translated
6. **The story** (sourced prose)
7. **Price guide** by grade bucket, from sales, with "based on n sales since
   2021" **[$]** "Buy one now" button
8. **Recent sales** table: date, house, grade, price, link to lot
9. **Spot a fake** for this type, link to fakes guide
10. **Known specimens** (museum examples, notable provenances)
11. **Where to buy** **[$]**: eBay (EPN-tagged search), VCoins, MA-Shops,
    upcoming lots at partner houses
12. More from this ruler, same reverse theme, same mint
13. Sources (numbered), "Report a mistake", added / updated dates
- Structured data: `CreativeWork` + `BreadcrumbList` (+ `Product` with
  `AggregateOffer` only when live offers exist)

### 5.2 Ruler hub — `/roman/{ruler}/`  (biggest long-tail traffic)
1. Name, reign, dynasty, portrait
2. "{Ruler} coins in 30 seconds": what exists, what it costs, what to look for
3. **Price ladder**: cheapest to most expensive way to own a coin of this
   ruler (bronze → silver → gold) **[$]**
4. All coin types grid (filter by denomination / metal / price)
5. Famous coins of this ruler (tagged `famous`)
6. Records: top 5 prices
7. Legend cheat-sheet: how this ruler's name appears on coins
8. Short bio (sourced)
9. Where to buy **[$]**, FAQ (value, rarity, fakes), sources
- Variants: `/roman/{ruler}/value/` is sections 3, 6, and full price tables

### 5.3 Roman hub — `/roman/`
1. What Roman coins are (one paragraph, answers the head term)
2. Browse by emperor (timeline), dynasty, denomination, mint
3. Twelve Caesars teaser, Famous coins strip
4. This month's top sales (auto from `/roman/sales/`)
5. Value and buying guides entry points **[$]**
6. Latest news / hoards
7. Stats bar: types, rulers, sales tracked, sources (like Helmet Archive's)

### 5.4 Value hub — `/roman/value/`
1. "How much are Roman coins worth?" direct answer: price bands by metal
   and grade, from data
2. What drives value: ruler, rarity, grade, portrait, provenance
3. Table: median price per ruler (sortable), per denomination
4. "Check your coin": identify → find type → see sales (links to OCRE tool
   and our search)
5. Records, FAQ **[$]** links to grading and to dealers

### 5.5 For sale — `/roman/for-sale/`  (Helmet Archive's `/market/`)
1. "Before you buy" checklist (provenance, fakes, export laws)
2. Live listings by ruler: EPN-tagged eBay searches, VCoins, MA-Shops **[$]**
3. Upcoming auctions with Roman lots (partner houses) **[$]**
4. Budget tiers: under €50, €50–200, €200–1,000, €1,000+ **[$]**
5. Disclosure: affiliate links, we do not sell coins

### 5.6 Twelve Caesars — `/roman/twelve-caesars/`
1. The 12, in order, each with cheapest-credible type and median price
2. Set cost calculator: budget / mid / premium (derived)
3. Hardest coins in the set (Otho, Caligula…), from data
4. Per-ruler links **[$]**

### 5.7 Monthly sales round-up — `/roman/sales/{yyyy}/{mm}/`  (the event loop)
1. Top 10 Roman lots of the month, with images (licensed) or links
2. Records broken, surprises vs estimate
3. Vote: coin of the month (engagement, newsletter hook)
4. Links into each type page (updates their price guides)

### 5.8 Fakes guide — `/roman/fakes/` and `/roman/fakes/{topic}/`
Topics: cast vs struck, tooled coins, "Bulgarian" dies, tourist fakes,
weight checks per denomination (derived from specimens), fake-prone types
(tagged `fakes.risk = very-high`).

### 5.9 Denomination, mint, dynasty, theme pages
Same shape as the ruler hub: intro, facts, price ladder, all types grid,
records, sources.

### 5.10 Shared blocks
- **Affiliate block** component: takes `{ruler, type?, denomination?}`,
  builds EPN search URL with `customid={page-path}.{block}`, Amazon tag for
  books. Disclosure line under every block.
- **Source list**: numbered, from `sources`, plus inline `[cite:id]` markers.
- **Report a mistake** form: page URL prefilled, needs a source link.

---

## 6. Worked example (YAML, abridged)

`src/content/rulers/brutus.yaml`
```yaml
slug: brutus
name: Brutus
fullName: { value: "Marcus Junius Brutus", sources: [wiki-ides-of-march-coin] }
culture: roman-republic
role: imperator
dynasty: null
reign: null              # not an emperor; years on coins come from the coin types
predecessor: null
successor: null
twelveCaesarsOrder: null
coinLegendNames: ["BRVT IMP"]
bio: "One of the leaders of the assassination of Julius Caesar on 15 March 44 BC…"
portrait: null
sources: [wiki-ides-of-march-coin]
```

`src/content/coin-types/rrc-508-3.yaml`
```yaml
id: rrc-508-3
slug: eid-mar-denarius
culture: roman-republic
title: Brutus EID MAR denarius
popularName: Ides of March coin
aliases: ["eid mar coin", "ides of march denarius", "brutus denarius"]
issuers: [brutus]
portraitOf: [brutus]
date: { value: { from: -43, to: -42, circa: false }, sources: [fitzwilliam-cm1474-1963] }
denomination: denarius
mint: brutus-military-mint
obverse:
  legend:          { value: "BRVT IMP L PLAET CEST", sources: [fitzwilliam-cm1474-1963] }
  legendExpanded:  { value: "BRVTus IMPerator, Lucius PLAETorius CESTianus", sources: [fitzwilliam-cm1474-1963] }
  translation:     { value: "Brutus, Imperator; Lucius Plaetorius Cestianus", sources: [fitzwilliam-cm1474-1963] }
  description:     { value: "Bare head of Brutus right", sources: [mfa-eid-mar] }
reverse:
  legend:          { value: "EID MAR", sources: [fitzwilliam-cm1474-1963] }
  legendExpanded:  { value: "EIDibus MARtiis", sources: [fitzwilliam-cm1474-1963] }
  translation:     { value: "On the Ides of March", sources: [fitzwilliam-cm1474-1963] }
  description:     { value: "Pileus (cap of liberty) between two daggers", sources: [fitzwilliam-cm1474-1963] }
references:
  - { catalogue: RRC, volume: null, number: "508/3", url: null, source: crawford-1974 }
rarity:
  catalogueRarity: null      # fill from Crawford
  knownSpecimens: null       # only from a source that counts them
themes: [assassination, propaganda]
tags: [famous, propaganda, portrait, rare]
story: >
  Struck by a mint travelling with Brutus's army shortly before Philippi
  [cite:fitzwilliam-cm1474-1963], the coin celebrates Caesar's murder…
significance: "The only Roman coin to name and celebrate a political assassination."
fakes:
  risk: very-high
  commonForgeries: null      # to be written from sources
  tells: []
related: []
heroImage: null              # candidate: CNG photo on Wikimedia Commons (CC BY-SA)
sources: [fitzwilliam-cm1474-1963, mfa-eid-mar, crawford-1974, wiki-ides-of-march-coin]
added: 2026-12-27
updated: 2026-12-27
```

Note how the rule works: `catalogueRarity`, `knownSpecimens` and
`commonForgeries` are `null` until a source is read, so they do not appear on
the page.

---

## 7. Storage and build

```
src/content/
  rulers/*.yaml  dynasties/*.yaml  coin-types/*.yaml  specimens/*.yaml
  denominations/*.yaml  mints/*.yaml  themes/*.yaml  hoards/*.yaml
  sources/*.yaml  auction-houses/*.yaml  articles/*.md
data/sales/<house>.jsonl          # bulk results, appended by importer scripts
scripts/
  import-sales-<house>.ts         # parse published results → Sale + Specimen stubs
  derive-prices.ts                # build-time price guides and records
  check-sources.ts                # CI: fail if a Sourced field lacks a valid source id
  check-images.ts                 # CI: fail on NC/ND licences or missing credit
```

Astro static build on Cloudflare (same stack as Helmet Archive). The CI
checks enforce the accuracy and image rules, so a bad entry cannot be
published.

---

## 8. Open questions

1. **Sales data source.** Scraping auction archives may break their terms;
   CoinArchives/acsearch are paid. Options: manual entry for the top N types,
   partnerships with houses for result feeds, or only linking to sales.
2. **Grade buckets.** NGC grades and dealer descriptions ("Good VF") need one
   mapping table; draft one before importing sales.
3. **Provincial coins (RPC).** Included in `culture` but out of launch scope?
4. **Launch scope.** Suggest: 12 Caesars + Brutus + 5 dynasties' worth of
   rulers, the 10 most-searched coin types per ruler, all hub, value,
   for-sale and fakes pages.
