---
name: FrontierLens & Plan Advisor
description: Broadsheet data-journalism design system for automated LLM capability monitoring and plan quota guidance.
colors:
  prussian-navy: "#1d4e89"
  prussian-navy-deep: "#12335b"
  prussian-navy-tint: "#e5eff8"
  prussian-navy-soft: "#f0f5fa"
  editorial-vermilion: "#c84b31"
  editorial-vermilion-deep: "#8f2f1b"
  editorial-vermilion-tint: "#fae8e4"
  editorial-vermilion-soft: "#fdf4f2"
  ochre-brass: "#b57c14"
  ochre-brass-light: "#e6c681"
  ochre-brass-tint: "#fbf2df"
  ochre-brass-ink: "#7c520a"
  archival-paper: "#f6f4ef"
  figure-plate: "#ffffff"
  warm-linen: "#ece8df"
  parchment-rule: "#dcd6ca"
  warm-stone: "#b9b1a2"
  carbon-ink: "#161616"
  warm-charcoal: "#4a463f"
  muted-sepia: "#736d63"
  dot-muted: "#c9c3b8"
  ramp-0: "#f3f1ec"
  ramp-1: "#d5e4eb"
  ramp-2: "#7baac2"
  ramp-3: "#2e6b8a"
  ramp-4: "#143a52"
typography:
  display:
    fontFamily: "Newsreader, Georgia, Times New Roman, serif"
    fontSize: "clamp(32px, 4vw, 48px)"
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Newsreader, Georgia, Times New Roman, serif"
    fontSize: "clamp(22px, 2.3vw, 27px)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.018em"
  title:
    fontFamily: "Newsreader, Georgia, Times New Roman, serif"
    fontSize: "16.5px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "IBM Plex Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  prose:
    fontFamily: "IBM Plex Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.68
  eyebrow:
    fontFamily: "IBM Plex Mono, ui-monospace, Cascadia Mono, Consolas, monospace"
    fontSize: "10.5px"
    fontWeight: 600
    letterSpacing: "0.1em"
  mono-kpi:
    fontFamily: "IBM Plex Mono, ui-monospace, Cascadia Mono, Consolas, monospace"
    fontSize: "clamp(24px, 2.5vw, 31px)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
    fontFeature: "tnum"
  mono-data:
    fontFamily: "IBM Plex Mono, ui-monospace, Cascadia Mono, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 600
    fontFeature: "tnum"
rounded:
  xs: "2px"
  sm: "3px"
  md: "4px"
spacing:
  shell-max: "1280px"
  shell-pad-x: "28px"
  section-y: "34px"
  plate-y: "18px"
  plate-x: "20px"
  grid-gap: "24px"
  control-gap: "6px"
components:
  button-default:
    backgroundColor: "{colors.figure-plate}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.xs}"
    padding: "6px 12px"
  button-default-hover:
    backgroundColor: "{colors.warm-linen}"
    textColor: "{colors.carbon-ink}"
  button-primary:
    backgroundColor: "{colors.carbon-ink}"
    textColor: "{colors.archival-paper}"
    rounded: "{rounded.xs}"
    padding: "6px 12px"
  button-primary-hover:
    backgroundColor: "#2e2c28"
    textColor: "{colors.archival-paper}"
  button-small:
    backgroundColor: "{colors.figure-plate}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.xs}"
    padding: "4px 10px"
  segmented-item-active:
    backgroundColor: "{colors.carbon-ink}"
    textColor: "{colors.archival-paper}"
    padding: "5px 10px"
  chip-active:
    backgroundColor: "{colors.carbon-ink}"
    textColor: "{colors.archival-paper}"
    rounded: "{rounded.xs}"
    padding: "7px 11px"
  badge-closed:
    backgroundColor: "{colors.prussian-navy-tint}"
    textColor: "{colors.prussian-navy-deep}"
    rounded: "{rounded.xs}"
    padding: "1px 6px"
  badge-open:
    backgroundColor: "{colors.editorial-vermilion-tint}"
    textColor: "{colors.editorial-vermilion-deep}"
    rounded: "{rounded.xs}"
    padding: "1px 6px"
  badge-signal:
    backgroundColor: "{colors.ochre-brass-tint}"
    textColor: "{colors.ochre-brass-ink}"
    rounded: "{rounded.xs}"
    padding: "1px 6px"
  figure-plate:
    backgroundColor: "{colors.figure-plate}"
    rounded: "{rounded.sm}"
    padding: "18px 20px 14px"
  tooltip:
    backgroundColor: "{colors.carbon-ink}"
    textColor: "{colors.archival-paper}"
    rounded: "{rounded.xs}"
    padding: "12px 14px"
---

# Design System: FrontierLens & Plan Advisor

## Overview

**Creative North Star: "The Broadsheet Observatory"**

FrontierLens and Plan Advisor are styled as a printed analytical broadsheet and scientific archive sheet — merging classical data journalism with academic rigor. Rather than imitating a SaaS control panel, the system places prose, ledger numbers, and interactive plates directly on warm archival paper, separated by crisp ink rules so every figure reads cleanly both on a laptop and across a 16:9 classroom projector.

Visual restraint is structural, not decorative. Pure white is reserved exclusively for data plates and structured tables so charts command immediate optical contrast against the paper canvas. Generic SaaS card soup, neon or purple gradients, decorative drop shadows, and rounded pill-card grids are explicitly rejected; semantic color appears only when encoding real model origin, licensing weight class, highlight state, or sequential benchmark performance.

**Key Characteristics:**
- Warm archival paper canvas (`#f6f4ef`) paired with strict white figure plates (`#ffffff`) reserved for charts and tables.
- Flat broadsheet hierarchy built with crisp `1px`, `1.5px`, `2px`, and `3px` ink rules — zero decorative shadows outside floating hover tooltips.
- Three-voice editorial typography pairing optical serif display (`Newsreader`), neutral humanist body (`IBM Plex Sans`), and tabular monospace figures (`IBM Plex Mono`).
- Colorblind-safe dual-accent semantic encoding (`Prussian Navy` `#1d4e89` vs. `Editorial Vermilion` `#c84b31`) reinforced by distinct marker geometry and diagonal hatching for missing data (`— ≠ 0%`).

## Colors

A restrained, colorblind-safe archival palette where semantic accents separate model blocs and weights while warm neutrals carry all structure and prose.

### Primary
- **Prussian Navy** (`#1d4e89`): Encodes USA and closed-weight frontier models, active links, keyboard focus rings (`2px solid #1d4e89`), and live sync dots. Paired with **Prussian Navy Deep** (`#12335b`) for text on tints, **Prussian Navy Tint** (`#e5eff8`) for closed-model badges and sorted column headers, and **Prussian Navy Soft** (`#f0f5fa`) for live status pills.

### Secondary
- **Editorial Vermilion** (`#c84b31`): Encodes China and open-weight challenger models as well as open-share bar segments. Paired with **Editorial Vermilion Deep** (`#8f2f1b`) for eyebrows, section kickers, reset actions, and text inside open-weight badges, **Editorial Vermilion Tint** (`#fae8e4`) for open-model badge fills, and **Editorial Vermilion Soft** (`#fdf4f2`) for subtle challenger highlights.

### Tertiary
- **Ochre Brass** (`#b57c14`): Marks EU attribution, active cross-linked selection borders, tooltip top rules, and student/EDU callout accents. Paired with **Ochre Brass Tint** (`#fbf2df`) for selected table rows, active bloc filters, and alert callouts, and **Ochre Brass Ink** (`#7c520a`) for accessible dark text on ochre tints.

### Neutral
- **Archival Paper** (`#f6f4ef`): Global page canvas and inverted button text on dark ink controls.
- **Figure Plate** (`#ffffff`): Reserved strictly for data charts, heatmap/data tables, input controls, and subtle button surfaces.
- **Warm Linen** (`#ece8df`): Sticky table header ground, button hover fill, and recessed control tint.
- **Parchment Rule** (`#dcd6ca`): Standard hairline divider between broadsheet sections, ledger columns, and table rows.
- **Warm Stone** (`#b9b1a2`): Interactive control borders, muted tooltip sub-labels, and dashed separators.
- **Carbon Ink** (`#161616`): Primary headlines, heavy masthead/section rules, active segmented/button fills, tooltip background, and leaderboard cell outlines.
- **Warm Charcoal** (`#4a463f`): Body prose, narrative summaries, and default secondary control labels.
- **Muted Sepia** (`#736d63`): Eyebrow metadata, control labels, footnotes, and table column sub-labels.
- **Dot Muted** (`#c9c3b8`): De-emphasized scatter points outside active filter or hover focus.

### Sequential Matrix Ramp
Perceptually uniform Prussian scale for benchmark heatmap cells from lowest to column-best:
- **Ramp 0** (`#f3f1ec`) → **Ramp 1** (`#d5e4eb`) → **Ramp 2** (`#7baac2`) → **Ramp 3** (`#2e6b8a`) → **Ramp 4** (`#143a52`).

### Named Rules
**The Two-Voice Semantic Rule.** Never mix decorative accent hues into charts or badges: Prussian Navy (`#1d4e89`) strictly denotes USA / closed-weight, Editorial Vermilion (`#c84b31`) strictly denotes China / open-weight, and Ochre Brass (`#b57c14`) strictly marks EU, EDU notices, or active cross-view selection.

**The Plate-Only White Rule.** Pure white (`#ffffff`) is reserved for `.figure-plate` data graphics, data tables, and compact form controls — never wrap narrative paragraphs, KPI cells, or executive summaries inside white card boxes.

**The Hatched-Gap Rule.** Missing benchmark cells and absent/legacy superpower entries never render as zero or empty white space; they use a `-45deg` diagonal hatch pattern with explicit `—` notation so `missing ≠ 0%`.

## Typography

**Display Font:** `Newsreader` (fallback `Georgia, 'Times New Roman', serif`) with optical sizing enabled for editorial authority in mastheads, section headlines, and tooltip model names.
**Body Font:** `IBM Plex Sans` (fallback `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`) for compact UI controls, matrix row names, and clear long-form analytical summaries.
**Label & Mono Font:** `IBM Plex Mono` (fallback `ui-monospace, 'Cascadia Mono', Consolas, monospace`) exclusively for tabular numeric figures, uppercase kickers, badges, and status metadata.

### Hierarchy
- **Display** (`Newsreader`, weight `600`, `clamp(32px, 4vw, 48px)`, line-height `1.06`, tracking `-0.025em`): Page masthead title only.
- **Headline** (`Newsreader`, weight `600`, `clamp(22px, 2.3vw, 27px)`, line-height `1.2`, tracking `-0.018em`): Major broadsheet section headings and chart story headlines.
- **Title** (`Newsreader`, weight `600`, `16.5px`, line-height `1.25`, tracking `-0.01em`): Compact card/panel subheadings, tooltip names (`15px`), and recommender verdict titles (`21px`).
- **Prose** (`IBM Plex Sans`, weight `400`, `15px`, line-height `1.68`, max measure `68ch`): Executive summaries and analytical takeaways.
- **Body** (`IBM Plex Sans`, weight `400`–`500`, `14px` base / `12.5px` dense UI, line-height `1.55`): Tables, buttons, matrix descriptions, and footnotes (`11.5px`).
- **Eyebrow** (`IBM Plex Mono`, weight `600`, `10.5px`, uppercase, tracking `0.1em`): Section kickers and metadata column labels (`10px`, tracking `0.06em–0.08em`).
- **Mono KPI** (`IBM Plex Mono`, weight `600`, `clamp(24px, 2.5vw, 31px)`, line-height `1.1`, tracking `-0.025em`, `tabular-nums`): Primary ledger metrics and bloc share figures (`26px`).
- **Mono Data** (`IBM Plex Mono`, weight `600`, `11.5px–12.5px`, `tabular-nums`): Matrix cells, prices, API multipliers, and sortable numeric columns.

### Named Rules
**The Tabular Figures Rule.** Every comparable numeric value — KPIs, scatter coordinates, matrix cells, token prices, percentages, and verdict prices — must render in `IBM Plex Mono` with `font-variant-numeric: tabular-nums` so columns align vertically on screen and projection.

## Layout

Centered single-column broadsheet shell (`max-width: 1280px`) with `20px 28px 64px` outer padding on desktop and `14px 16px 40px` below `640px`. Sections stack vertically with `34px` top/bottom breathing room separated by `1px solid #dcd6ca` horizontal rules; the final section omits its bottom border before the `2px solid #161616` footer rule.

- **Masthead Grid:** Utility bar on top (`border-bottom: 1px solid #dcd6ca`), followed by an asymmetric `minmax(0, 1.3fr) minmax(240px, 0.7fr)` title/lead split (`24px` gap) anchored beneath a `3px solid #161616` top border.
- **Asymmetric KPI Ledger:** Four-cell hairline grid (`1.2fr 1.25fr 1fr 1fr`) between a `2px` top ink rule and `1px` bottom ink rule; collapses to `2 × 2` at `≤ 1024px` and `1` column at `≤ 640px`.
- **Summary Band:** `minmax(0, 1.75fr) minmax(260px, 0.9fr)` prose-and-specs split (`36px` gap); collapses to `1` column at `≤ 1024px`.
- **Superpower Balance:** Full-width interactive half-year race plate above a `3`-column hairline grid (`22px` horizontal padding) and a `3`-column diagonally hatched absent/legacy strip (`1px dashed #b9b1a2` dividers); collapses to `1` column at `≤ 1024px`.
- **Advisor Recommender & Verdict Strip:** `minmax(0, 1.5fr) minmax(0, 1fr)` multi-select controls (`24px` gap) over a `1.25fr 1.2fr 1fr` hairline verdict strip and an expandable `1.1fr 1.2fr 1fr` inline matrix detail drawer; all collapse to `1` column at `≤ 1024px`.
- **Data Plates & Scroll Tables:** Scatter/race/pipeline SVGs enforce `min-width: 680px` (`780px` for pipeline) inside horizontally scrollable containers; matrices enforce `min-width: 960px` (`760px` for radar/catalog tables, `max-height: 460px` vertical scroll with sticky `thead`).

## Elevation & Depth

This system is a **flat printed broadsheet**: layout hierarchy comes entirely from ink-rule weights, archival-to-white tonal shifts, and generous whitespace — never from stacked drop shadows or frosted glass.

### Shadow Vocabulary
- **No resting elevation:** Sections, KPI cells, plates, buttons, chips, drawers, and badges use `box-shadow: none`.
- **Tooltip lift** (`0 10px 28px rgba(22, 22, 22, 0.22)`): Used exclusively on `.floating-tooltip` hover overlays (`z-index: 60`) so dark ink readouts cleanly separate above dense scatter plots.
- **Inset matrix highlight** (`inset 0 0 0 1.5px #161616` on column leaders; `inset 0 1.5px 0 #b57c14, inset 0 -1.5px 0 #b57c14` on selected cross-linked rows): Zero-blur hairline framing that preserves exact row geometry.

### Named Rules
**The Ink-Rule Hierarchy Rule.** Communicate structural rank with rule weight — `3px` for masthead top, `2px` for major ledger/table/footer anchors, `1.5px` for table headers and detail drawers, `1px` for section and grid dividers, and `1px dashed` for secondary/absent strips — never with ambient card shadows.

## Shapes

Deliberately crisp, geometric, print-cut corners keep the interface disciplined and archival:

- **Extra-small radius (`2px`):** Buttons, segmented controls, chips, badges, inputs, selects, tooltips, status pills, and matrix heatmap boxes.
- **Small radius (`3px`):** `.figure-plate` and `.figure-plate-flush` data containers.
- **Medium radius (`4px`):** Reserved token for rare larger framed surfaces.
- **Redundant geometric encoding:** KPI markers and chart encodings pair color with form — Prussian Navy circles (`border-radius: 50%`) for closed-weight/USA, rotated Vermilion diamonds (`transform: rotate(45deg)`) for open-weight/China, solid Carbon Ink squares for totals, and Ochre Brass rects (`1px` radius) for EU/highlights.
- **Focus rings:** Crisp `2px solid #1d4e89` outline with `2px` offset on `:focus-visible`.

## Components

All components inherit archival ink rules, `2px`–`3px` sharp corners, and immediate state contrast with `0.12s–0.14s ease` color transitions.

- **Buttons (`.btn`, `.btn-primary`, `.btn-sm`):** Crisp `2px`-radius action triggers. Default uses `#ffffff` fill, `1px solid #b9b1a2` border, `#161616` text, `6px 12px` padding (`4px 10px` small); hover shifts to `#ece8df` with `#161616` border; disabled drops to `opacity: 0.55`. Primary uses `#161616` fill and `#f6f4ef` text (hover `#2e2c28`).
- **Segmented Controls (`.segmented`, `.seg-btn`):** Single-row joined toggle bar (`1px solid #b9b1a2` outer frame, `2px` radius) for binary/mode switches (`EST | ENG`, `Global ECI | EKI`, `Light | Medium | High`, `Tudeng / EDU | Tavakasutaja`). Inactive items sit transparently (`5px 10px` padding, `#4a463f` text) with `1px solid #dcd6ca` dividers; hover fills `#ece8df`; active fills `#161616` with `#f6f4ef` text.
- **Selection & Provider Chips (`.rec-chip`, `.provider-chip`, `.toggle-chip`):** Compact `2px`-radius filter and multi-select controls (`1px solid #b9b1a2`, `#ffffff` fill). Recommender chips use `7px 11px` padding with a sub-hint (`10.5px`) and active `#161616` fill plus warm ochre checkmark (`#e6c681`). Provider chips (`4px 10px`) pair a `7px` color dot with bold active state on `#f6f4ef` and `#161616` border. Toggle checkboxes inherit `accent-color: #1d4e89`.
- **Filter Select & Search Input (`.cvi-select`, `.search-box input`):** Sharp `2px`-radius form fields (`1px solid #b9b1a2`, `#ffffff` fill). Selects draw a custom dual-triangle chevron with `4.5px 26px 4.5px 10px` padding; search inputs widen to `250px` (`100%` on `≤ 640px`) with `6px 12px 6px 32px` padding and `#1d4e89` focus border plus `#e5eff8` focus ring.
- **Badges & Live Status Pill (`.badge-*`, `.status-pill`):** Compact `IBM Plex Mono` uppercase tags (`10px`, `1px 6px` padding, `2px` radius): Closed (`#e5eff8` / `#12335b`), Open (`#fae8e4` / `#8f2f1b`), Signal/EDU (`#fbf2df` / `#7c520a`), Neutral (`#ece8df` / `#4a463f`). Live status pill (`4px 10px`, `11px` mono) shows a `6px` dot (pulsing `1.1s` during sync, Prussian Navy on live, muted linen offline).
- **Broadsheet Masthead (`.top-header`):** Top-anchored `3px solid #161616` header with utility row (edition stamp, language switch, sync pill, cross-surface link) above the italic serif kicker, `Newsreader` `H1`, and left-ruled lead paragraph.
- **Asymmetric KPI Ledger (`.kpi-ledger`):** Hairline-divided 4-column metric strip sitting directly on `#f6f4ef` paper (never boxed in white cards), pairing a geometric marker + mono eyebrow label with a large `tabular-nums` value and concise caption.
- **Figure Plate & Floating Tooltip (`.figure-plate`, `.floating-tooltip`):** Pure white (`#ffffff`) chart container (`1px solid #dcd6ca`, `3px` radius, `18px 20px 14px` padding) with legend strip and footnote rule. Hovering points invokes the dark `#161616` tooltip (`2px solid #b57c14` top border, `0 10px 28px rgba(22, 22, 22, 0.22)` shadow, `250px–315px` width) displaying a `Newsreader` title and aligned mono key-value grid.
- **Cross-Linked Heatmap Matrix & Inline Plan Drawer (`.matrix-table`, `.plan-detail-drawer`):** Sticky `#ece8df` header (`1.5px solid #161616` bottom border), `#e5eff8` active sorted header, `32px` sequential Prussian heat boxes (`2px` radius, hatched `.missing` state for absent cells, inset `#161616` leader outline), ochre `#fbf2df` cross-linked selected row, and expandable `#faf8f4` 3-column detail drawer (`1.5px solid #161616` top border) in Plan Advisor.
- **Needs Recommender & 3-Column Verdict Strip (`.recommender-panel`, `.verdict-grid`):** Hairline-framed advisor tool (`2px` top, `1px` bottom ink rule) pairing multi-select need/budget chips with a 3-column verdict readout featuring color-coded mono kickers (Navy / Vermilion / Ochre), `Newsreader` `21px` plan title, mono price, and dashed metadata footer.

## Do's and Don'ts

### Do:
- **Do** place every page section directly on Archival Paper (`#f6f4ef`) and reserve Figure Plate white (`#ffffff`) strictly for charts, data tables, and form controls.
- **Do** encode model origin and weight class redundantly with both color (`#1d4e89` Prussian Navy vs. `#c84b31` Editorial Vermilion) and shape (circle vs. rotated diamond).
- **Do** render every number, percentage, price, multiplier, and matrix score in `IBM Plex Mono` with `font-variant-numeric: tabular-nums`.
- **Do** display missing benchmark cells and absent superpowers using the `-45deg` diagonal hatch pattern with explicit `—` or `0` labeling so absence is never confused with a low score.
- **Do** build structural hierarchy through crisp ink-rule weights (`3px` masthead, `2px` ledger/footer, `1.5px` table headers, `1px` section dividers) and sharp `2px–3px` radii.
- **Do** keep `focus-visible` outlines (`2px solid #1d4e89`, `2px` offset) intact on every button, segmented switch, chip, table row, and link.

### Don't:
- **Don't** wrap prose summaries, KPI cells, or superpower columns inside shadowed white SaaS card boxes or rounded pill containers (`border-radius > 4px` outside circular markers/dots).
- **Don't** introduce neon colors, purple-to-blue gradients, dark-mode backgrounds, or decorative `box-shadow` elevations beyond `.floating-tooltip` (`0 10px 28px rgba(22, 22, 22, 0.22)`).
- **Don't** use `Prussian Navy`, `Editorial Vermilion`, or `Ochre Brass` purely for decoration; each carries a fixed semantic meaning across both FrontierLens and Plan Advisor.
- **Don't** replace `Newsreader`, `IBM Plex Sans`, or `IBM Plex Mono` with generic defaults such as `Inter`, `Space Grotesk`, or `JetBrains Mono`.
- **Don't** rely on color alone to indicate active sort columns, selected matrix rows, missing data, or USA/China distinctions.
