# AGENTS.md — SpecEngine Architecture & Engineering Standards

> **Project:** SpecEngine — Local PC Shop Storefront & Deterministic Smart Budget Builder
> **Phase 1 Scope:** 100% Frontend Presentation Demo using hardcoded, Zod-validated local TypeScript data. Zero backend, database, or auth code until a client deposit is secured.

---

## 1. Repository Layout (Co-Located Feature Architecture)

```text
src/
├── app/                         # Next.js App Router pages (/, /pricelist, /docs), OG image, /api/quote-card
├── components/ui/               # shadcn/ui primitives (Base UI / base-nova style)
├── config/
│   └── active-store.ts          # Single-line ACTIVE_STORE pointer (single-tenant root `/`)
├── data/
│   ├── schemas.ts               # Zod schemas: StoreConfig, CatalogPart, BuildState
│   ├── stores/[slug].config.ts  # Store branding (--primary), branches, Messenger/Viber, policyFooter
│   └── catalogs/[slug].catalog.ts # Curated ~36 PH-market parts (Zod-validated)
├── engine/                      # 100% pure, framework-agnostic TypeScript + co-located *.test.ts
│   ├── compatibility.ts         # Layer 1 hard checks + Layer 2 penalties + affectedSlots + balance
│   ├── scoring.ts               # Nested CES / Cobb-Douglas utility + normalized weights + monitorTier
│   ├── solver.ts                # Exact Stage-2 Pareto convolution + Kneedle + TOPSIS (WeakMap cached)
│   ├── capabilities.ts          # Plain-English readiness & compatible 1-tap Quick Upgrades
│   └── *.test.ts                # Vitest unit tests + ₱20k–₱140k 225-case budget-sweep invariant suite
├── features/                    # Co-located feature UI + feature-local helpers
│   ├── budget-builder/          # 3-step guided onboarding, controls, 3-tier cards, split bar
│   ├── customize-drawer/        # 2-mode Quick Upgrades + 10-slot swapper, delta pricing, ghost filtering
│   ├── pricelist/               # Sub-50ms search table, CSV/JSON upload bar, Cash/SRP toggle
│   ├── quote-export/            # Sticky bottom quote bar, Copy-First Messenger/Viber, URL, PNG
│   ├── rig-stage/               # Live plain-English capability & clickable spec strip
│   └── storefront/              # Header, Hero, Sample Use Cases, Footer
└── lib/                         # Cross-feature utilities (catalog-import.ts, use-active-catalog.ts, build-url.ts, format-quote.ts, quote-card.ts)
```

### Placement Rules
- **Pure domain logic** goes in `src/engine/` with **zero React, Next.js, or DOM imports**. Co-locate unit tests (`*.test.ts`) beside the modules they test.
- **Feature UI & local helpers** live under `src/features/<feature>/`. Only promote a helper to `src/lib/` when two or more features share it.
- **shadcn/ui primitives** live strictly in `src/components/ui/`. Note: this repo uses `shadcn` `base-nova` (`@base-ui/react`), so polymorphic triggers use Base UI's `render` prop—**not** Radix's `asChild`.

---

## 2. Hard Engineering Rules

1. **Strict TypeScript (`no any`):** Never use `any`, `@ts-ignore`, or unchecked casts. Validate external/URL/catalog data with Zod (`zod@^4`).
2. **Zero Backend / DB / Auth in Phase 1:** Do not introduce Supabase, Prisma, auth flows, or server persistence. All catalog and store config data is local, Zod-validated TypeScript selected by `src/config/active-store.ts`.
3. **2-Layer Compatibility & 2-Stage Solver Invariants:**
   - **Layer 1 (Hard Blocks):** Socket, DDR type + RAM stick count <= `ramSlots`, Case form factor, GPU length & Cooler height clearances, NVMe `m2Slots >= 1`, PSU wattage `>= Math.ceil((cpuTdp + gpuTgp + 120) * 1.35)` + `pcie8PinCount >= requiredPcie8Pin`, mandatory aftermarket cooler when `includesCooler === false || tdpWatts > 65`, mandatory discrete GPU when `hasIgpu === false`, and no HDD-only boot drives.
   - **Layer 2 (Penalties & Advisories):** VRM vs. CPU power tier, PSU quality tier vs. GPU tier (block `"entry"` PSU on mid/high dGPU), dual-channel RAM preference (heavier penalty on dGPU rigs), PCIe 4.0 x4/x8 GPU on PCIe 3.0 board penalty, 20mm `GPU_TIGHT_FIT` warning, directional `balance` verdict, and `affectedSlots` per issue.
   - **2-Stage Exact Pareto Solving:** Stage 1 enumerates valid core platforms `(CPU + Motherboard + RAM + GPU? + mandatory Cooler?)`; Stage 2 applies MCKP dominance pruning + exact Pareto convolution over `PSU`, `Case`, `Storage`, and scope-matched `Monitor`/`Peripherals` (cached per `(catalog, scope, useCase)` in a `WeakMap`). Score core `(CPU, GPU, RAM)` with Nested CES / Cobb-Douglas utility; select Option 3 via Kneedle knee-point detection and Option 2 via Anchor-Bounded TOPSIS.
   - **Monotonicity & Distinctness:** For every normal budget, enforce distinct part sets with `price(Opt 1) < price(Opt 2) < price(Opt 3)` and `score(Opt 1) <= score(Opt 2) < score(Opt 3)`. Never return an empty state: handle sub-minimum budgets (Minimum Viable Reliable Build + badge) and above-maximum budgets (Flagship + custom-order CTA).
   - **Deterministic Tie-Breaking:** `(1) perfScore / cashPrice`, `(2) lower cashPrice`, `(3) lexicographical part.id`.
4. **Messenger IAB (In-App Browser) Rules:**
   - **Quote Card PNG:** Server-rendered via `next/og` (`ImageResponse`) at `/api/quote-card?b=...` (never `html-to-image`). Deliver with 3-tier fallback: `navigator.share({ files })` → `<a download>` → in-modal `<img>` preview (*"Long-press to Save/Share"*).
   - **Copy-First Handoff:** Always copy the formatted text quote (with `execCommand('copy')` fallback) + show toast before opening `m.me/<page>?text=...` or Viber.
   - **Zero `backdrop-blur`:** Use solid opaque surfaces everywhere to avoid WebView rendering bugs and mobile frame drops.
5. **Visual Authority (`DESIGN.md`):** Follow `DESIGN.md` strictly—light-first showroom tokens, single-token `--primary` reskinning, `400/600` weight discipline, `tabular-nums` on every price/wattage, zero gradients, and `mobile-native` touch/viewport rules.
6. **Grid Truncation & Shared GPU Labels:** Inside CSS grids, any `flex-col items-start` cell that truncates user/catalog text must set `w-full overflow-hidden` on the cell and `w-full min-w-0` on the inner flex wrapper before `truncate`. Always format GPU display labels via shared `formatShortGpuName()` in `src/lib/format-quote.ts` (never duplicate local regexes).

---

## 3. Skill Routing

`DESIGN.md` is locked—do **not** regenerate it with `house-design-system`. **Override rule:** `DESIGN.md` wins on SpecEngine constraints (**Light-First Restraint**, **zero `backdrop-blur`/Liquid Glass** for Messenger IAB, and **Utility Surface motion budget**—no dark-hero default, no flagship scroll-scrubbing, and no ambient float).

| Task / Phase | Load These Skills & Mandatory Refs (in order) | Notes |
| :--- | :--- | :--- |
| **Before Any UI Build (Restraint & Layout)** | 1. `_on-demand/apple-design-skills/skills/apple-design/references/restraint-and-antislop.md`<br>2. `_on-demand/apple-web-restraint/SKILL.md` (`patterns.md`, `checklist.md`)<br>3. `_on-demand/apple-design-skills/skills/apple-design-web/references/web-applecom-language.md` | Read before writing JSX/CSS. Enforces light-first `#FFFFFF`/`#F5F5F7` bands, `< 30%` container budget, hairline grids, and anti-slop discipline. Ignore Liquid Glass blur and dark-hero defaults. |
| **UI Components, Tokens & A11y** | `ui-guardrails`, `shadcn`, `modern-web-guidance`, `_on-demand/apple-design-skills/skills/apple-design-foundations/SKILL.md` (`references/typography.md`, `references/layout-grid-spacing.md`) | Follow `DESIGN.md` tokens, Base UI (`render` prop), `400/600` weights, and `tabular-nums`. |
| **Interactions, Drawers & Utility Motion** | `emil-design-eng`, `_on-demand/apple-design/SKILL.md`, `_on-demand/apple-design-skills/skills/apple-design-interaction/SKILL.md` | Utility motion only: `--ease-out`, `.pressable` (`scale(0.97)`), `clip-path` tabs, `.step-reveal (240ms)`, 1:1 mobile drawer physics, `prefers-reduced-motion`. |
| **React & Next.js Performance** | `vercel-react-best-practices` | Keep solver/client islands lean; avoid unnecessary client boundaries. |
| **Mobile / Messenger IAB Ergonomics** | `_on-demand/mobile-native/SKILL.md` | Enforce `16px` inputs, `44px+` targets, safe-area sticky bar, `100dvh` drawer, zero `backdrop-blur`. |
| **User-Facing Copy, OG & README** | `humanizer`, `_on-demand/taste-copywriting/SKILL.md` (add `_on-demand/cro/SKILL.md`, `_on-demand/copywriting/SKILL.md`, `_on-demand/product-marketing/SKILL.md` for landing/funnel copy if needed) | Plain, factual PH buyer copy; no AI fluff or sales hype. |
| **Post-Build Audit & Visual Gate** | 1. `_on-demand/apple-web-restraint/checklist.md` & `review.md`<br>2. `_on-demand/apple-hig-reviewer/SKILL.md` (`references/tokens.md`, `references/code-audit.md`)<br>3. `_on-demand/impeccable/SKILL.md` | Run Squint Test, Strip-Box Test, zero text-only cards, contrast, and 44px target checks. |
| **Do NOT Use on This Repo** | ~~`design-taste-frontend`~~, ~~`taste-design`~~, ~~`editorial-tech`~~, ~~`apple-design-materials` (Liquid Glass blur)~~ | Clash with `DESIGN.md` restraint or Messenger IAB zero-blur invariant. |

---

## 4. Verification Gate

Before marking any task or PR complete, run and report fresh output from:

```bash
pnpm exec tsc --noEmit && pnpm test
```

For layout, routing, or OG/API changes, also verify a full production build:

```bash
pnpm build
```

---

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
