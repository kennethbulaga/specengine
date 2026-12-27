# DESIGN.md — SpecEngine Design System

> **Aesthetic Authority:** Light-First Apple Restraint (`apple-design-skills` — `restraint-and-antislop.md`, `web-applecom-language.md`, `apple-design-foundations` + `emil-design-eng`). Pure `#FFFFFF` and `#F5F5F7` alternating bands, generous whitespace, tight-tracked display typography, a single brand accent, and zero decorative gradients, wireframes, or `backdrop-blur`.

---

## 1. Surface Rhythm (Light-First)

| Band | Surface | Role |
| :--- | :--- | :--- |
| **Header & Hero** | `#FFFFFF` | 48px solid white nav with SpecEngine mark, tight-tracked display headline, single primary pill + chevron link, and Before/After Messenger product contrast. |
| **Quote Engine** | `#FFFFFF` / `#F5F5F7` | 3-step progressive disclosure onboarding (`Use Case` → `Setup Scope` → `Target Budget`), live plain-English capability readout, and shadow-only 3-tier cards. |
| **How the Solver Works** | `#FFFFFF` | Hairline 2×2 technical spec grid with direct `src/engine/*` file pointers. Zero card clutter. |
| **Footer** | `#F5F5F7` | Quiet 12px single-row Apple-style light-gray footer with `1px` top hairline. |

---

## 2. Color Tokens & Single-Token White-Labeling

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--background` | `#FFFFFF` | Primary light canvas & tier cards |
| `--secondary` / `--muted` | `#F5F5F7` | Alternating bands, subtle wells, footer |
| `--foreground` | `#1D1D1F` | Primary ink |
| `--muted-foreground` | `#6E6E73` | Secondary ink (specs, deltas, fine print) |
| `--primary` | `#1B5CFF` | Single shop brand accent (CTAs, active tier ring, links) |
| `--primary-foreground` | `#FFFFFF` | Ink on `--primary` |
| `--status-ok` | `#1D8348` | Compatible, in-stock, optimal PSU headroom |
| `--status-warn` | `#B45309` | Tight PSU headroom, sub-minimum budget notice |
| `--destructive` | `#D70015` | Hard incompatibility, out of stock |
| `--border` / `--input` | `rgba(0,0,0,0.09)` / `0.16` | Crisp hairlines |

- **Single-Token Reskinning:** Rebranding a shop in `src/data/stores/[slug].config.ts` overrides only `--primary` (`theme.primaryHex`).
- **Zero Gradients & Zero `backdrop-blur`:** Every surface stays solid and opaque for 60fps performance in Facebook Messenger's In-App Browser (IAB).

---

## 3. Typography & Iconography

- **Typeface:** [`Allo`](https://allo.joshpuckett.me/) (`allo-font`, OFL-1.1 variable font with optical sizing) with `-apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif` fallback.
- **Weight Discipline (`400 / 600`):** `600` for headings, totals, part names, and CTAs; `400` for body copy and specs.
- **Tracking & Numerics:** `-0.035em` on hero display headlines, `-0.025em` on section titles, and mandatory `tabular-nums` on every peso price (`₱38,850`), delta (`+₱1,200`), wattage (`300W / 650W`), and percentage.
- **Icon Set:** `@phosphor-icons/react` (`@phosphor-icons/react/dist/ssr` in Server Components) with `weight="duotone"` for feature icons, `weight="fill"` for status indicators, and `weight="bold"` for chevrons and arrows.

---

## 4. Motion & Mobile Guardrails

- **Restrained Utility Motion (`emil-design-eng`):** Custom `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `.pressable` (`:active { scale(0.97) }`), `clip-path: inset()` gliding segmented controls, and `.step-reveal` (`240ms`), all guarded by `prefers-reduced-motion: reduce`.
- **Two-Mode Customize:** Split-screen dialog on desktop (`>= 1024px`) and native bottom drawer on mobile (`< 1024px`) with **Quick Upgrades** (1-tap beginner swaps) and **All Parts (10)** (radio-card delta swapper with inline ghost filtering).
- **Mobile & Messenger IAB:** Minimum `16px` input font size, `44px+` (`min-h-11`) touch targets, `safe-area-inset-bottom` sticky bar padding, and server-rendered Quote Card PNG (`/api/quote-card`) with 3-tier delivery (`navigator.share` → `<a download>` → in-modal `<img>` long-press).
