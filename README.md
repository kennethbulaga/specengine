<p align="left">
  <img alt="SpecEngine" src="./src/app/icon.svg" width="44" height="44" />
</p>

# SpecEngine

Deterministic 3-tier PC budget solver and white-label quote storefront for local PC shops.

**Live Demo:** [specengine.kennethbulaga.co](https://specengine.kennethbulaga.co/) · **Docs:** [/docs](https://specengine.kennethbulaga.co/docs) · **Need shop setup?** [kennethbulaga.co](https://kennethbulaga.co)

Buyers answer three plain questions (workload, setup scope, and peso budget) to compare three compatible builds sourced strictly from in-stock Cash and SRP inventory, then export a shareable link and server-rendered Quote Card PNG to Messenger or Viber.

## Quickstart

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

- **`/`** — Product overview, Before/After Messenger quote comparison, and 1-click sample use cases.
- **`/builder`** — Dedicated Quote Engine with 3-step guided onboarding, solving transition, plain-English capability readout, 3 verified build tiers, spec sheet dialog, and 2-mode Customize (`Quick Upgrades` and `All Parts`).
- **`/pricelist`** — Instant Cash and SRP parts table with search, category filters, and client-side Excel (`.xlsx`), CSV, and JSON pricelist upload.
- **`/docs`** — Full documentation covering the 3-tier funnel logic, Pareto solver math, 2-layer compatibility rules, and white-label setup.
- **`/api/quote-card`** — Server-rendered PNG quote card (`next/og`) for Facebook Messenger's in-app browser.

## Try Your Own Shop Pricelist (No Code Required)

Click **Upload Excel / CSV** on `/builder` or `/pricelist` (or download the **Sample CSV** first). The browser-side parser in [`src/lib/catalog-import.ts`](./src/lib/catalog-import.ts) reads single-sheet or multi-tab `.xlsx` workbooks (`read-excel-file`, lazy-loaded), CSVs, and JSON files, detecting common spreadsheet columns (`Item`, `Cash`, `SRP`, `Qty`), skipping leading title rows, inferring hardware compatibility specs from product names, and validating every row with Zod. Uploaded files stay local to your browser via `localStorage`.

## Deterministic Engine

All solver and compatibility logic lives in [`src/engine/`](./src/engine/) as pure TypeScript with zero React, Next.js, or DOM imports:

- [`compatibility.ts`](./src/engine/compatibility.ts) — Layer 1 hard blocks (socket, DDR type, RAM slots, case form factor, GPU length, cooler height, M.2 NVMe boot, PCIe 8-pin connectors, `1.35x` PSU wattage headroom, Tray/MPK mandatory cooler, discrete GPU requirement) and Layer 2 advisories (VRM tier, single-channel RAM, PCIe 3.0 x8 GPU, 20mm tight fit).
- [`scoring.ts`](./src/engine/scoring.ts) — Nested CES / Cobb-Douglas core utility over `(CPU, GPU, RAM)` with active-slot weights normalized to `1.0`.
- [`solver.ts`](./src/engine/solver.ts) — Stage-1 core enumeration + Stage-2 MCKP dominance pruning and exact Pareto convolution (`WeakMap`-cached), selecting Option 1 on the strict-budget frontier, Option 3 via Kneedle knee-point detection, and Option 2 via Anchor-Bounded TOPSIS.
- [`capabilities.ts`](./src/engine/capabilities.ts) — Translates hardware tiers into plain-English readiness and computes compatible 1-tap Quick Upgrades.

## White-Label Configuration

The default sample storefront (`Kenneth PC Shop`, 36 Philippine-market parts) is wired through one pointer file:

- [`src/config/active-store.ts`](./src/config/active-store.ts) — selects the active store config and catalog
- [`src/data/stores/ph-demo.config.ts`](./src/data/stores/ph-demo.config.ts) — store name, `--primary` accent hex, branches, and contact channels
- [`src/data/catalogs/ph-demo.catalog.ts`](./src/data/catalogs/ph-demo.catalog.ts) — Zod-validated Cash and SRP parts list

To connect a database, Google Sheets feed, WooCommerce/Shopify store, or POS API in production, feed any `CatalogPart[]` array validated by `CatalogSchema.parse(...)` directly into `src/engine/solver.ts` (see [Production Integration Paths](https://specengine.kennethbulaga.co/docs#production)). Non-technical shop owners can request done-for-you setup at [kennethbulaga.co](https://kennethbulaga.co).

## Verification

```bash
pnpm exec tsc --noEmit && pnpm test
pnpm build
```

The Vitest suite runs 30 tests across `solver.test.ts` (including a 225-case ₱20,000–₱140,000 budget sweep), `capabilities.test.ts`, and `catalog-import.test.ts`.

## Deployment

Set `NEXT_PUBLIC_SITE_URL` in your hosting environment (for Open Graph image URLs) and deploy to Vercel with default Next.js settings.

## License & Attribution

[MIT](./LICENSE). Storefront footers and exported Quote Card PNGs include a small **Powered by SpecEngine** credit by default; keeping this attribution on free white-label deployments is appreciated.
