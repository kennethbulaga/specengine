# SpecEngine — Logo Guidelines

## 1. The logo
- **Idea**: Two 45°-chamfered halves interlocking across a precision diagonal gap to form a deterministic **S**, expressing guaranteed PC part compatibility without literal hardware clichés.
- **Versions**:
  - **Horizontal (primary)**: `specengine-horizontal.svg`
  - **Stacked**: `specengine-stacked.svg`
  - **Symbol-only**: `specengine-symbol.svg` (and `specengine-symbol-small.svg` for 16–32 px sizes)
  - **Wordmark-only**: `specengine-wordmark.svg`
- **Master files**: `public/brand/` (100% outlined vector SVG paths with zero `<text>` font dependencies, plus 1200 px PNG horizontal exports and web/PWA icon set).

## 2. Clear space
Keep a clear zone of **1 × bar thickness** (`36` units on the `256` symbol grid — equal to the stroke width of the `Keyed S`) on all four sides around the symbol or lockup. The zone scales proportionally with the logo.

## 3. Minimum size
| Version | Screen | Print |
| :--- | :--- | :--- |
| Horizontal lockup | `120 px` wide | `30 mm` wide |
| Stacked lockup | `80 px` wide | `20 mm` wide |
| Symbol | `16 px` (use `specengine-symbol-favicon.svg` / `favicon.ico`) | `6 mm` |

## 4. Colour
Aligned with [DESIGN.md](../../DESIGN.md) light/dark showroom tokens:

| Token / Name | HEX | RGB | CMYK (approx.) | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Showroom Ink** (`--foreground`) | `#1D1D1F` | `29, 29, 31` | `6, 6, 0, 88` | Default logo on light surfaces |
| **Action Blue** (`--primary` light) | `#0066CC` | `0, 102, 204` | `100, 50, 0, 20` | Brand accent tile, mono brand variant |
| **Action Blue Dark** (`--primary` dark) | `#0071E3` | `0, 113, 227` | `100, 50, 0, 11` | Accent on dark showroom surfaces |
| **Apple Parchment** (`--background`) | `#F5F5F7` | `245, 245, 247` | `1, 1, 0, 3` | Light showroom canvas |
| **Dark Showroom** (`--background` dark) | `#141415` | `20, 20, 21` | `5, 5, 0, 92` | Dark canvas (use white reversed logo) |
| **Pure White** | `#FFFFFF` | `255, 255, 255` | `0, 0, 0, 0` | Reversed logo on `#0066CC` or `#141415` |

**Approved logo/background pairs**:
- Showroom Ink (`#1D1D1F`) or Black (`#000000`) on `#FFFFFF` / `#F5F5F7`
- Pure White (`#FFFFFF`) on `#0066CC` / `#141415` / `#1D1D1F`
- Action Blue (`#0066CC`) mono variant on `#FFFFFF` / `#F5F5F7`

**White-label store reskinning**: When rebranding SpecEngine for a partner shop (`src/data/stores/[slug].config.ts`), apply the partner's `--primary` hex only to the icon tile background or mono accent; keep the mark geometry unchanged.

## 5. Typography
- **UI & Headlines**: `Inter` (`400` Regular, `600` SemiBold; `-0.025em` tracking on headings `>= 20 px`; `tabular-nums` on all prices and wattages). Fallback: `-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif`.
- **Wordmark**: Custom geometric outlined paths (`SPECENGINE`) — never recreate by typing in a stock font.
- **Licence**: `Inter` is open-source under the SIL Open Font License (OFL 1.1).

## 6. Don'ts
- Don't stretch, squash, or rotate the mark.
- Don't add gradients, drop shadows, neon glows, or `backdrop-blur` behind the logo.
- Don't close or alter the 45° diagonal interlock gap.
- Don't rearrange or rescale the symbol relative to the wordmark inside a lockup.
- Don't place low-contrast colour combinations on busy photography without a solid `#FFFFFF`, `#1D1D1F`, or `#0066CC` container.

## 7. Notes & Clearance
- Vector paths are clean closed polygons with zero `<text>`, `<mask>`, or raster elements (`svg_audit.py`: 100/100).
- Run a trademark and reverse-image search before registering or launching commercially.
