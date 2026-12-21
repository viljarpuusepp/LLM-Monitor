---
name: FrontierLens & Plan Advisor
description: High-contrast international wayfinding design system for automated LLM capability monitoring and plan quota guidance.
world: "wayfinding-cartography-signage-terminal-yellow-wayfinding"
colors:
  sign-yellow: "#f5c400"
  sign-yellow-tint: "#fff6cc"
  sign-yellow-ink: "#6e5200"
  sign-yellow-deep: "#b88a00"
  sign-black: "#111214"
  panel-frame: "#1a1d21"
  optical-white: "#ffffff"
  surface-gray: "#f2f3f5"
  divider-gray: "#d5d9de"
  rule-gray: "#8f969e"
  ink-secondary: "#3d4248"
  ink-muted: "#555c65"
  dot-muted: "#c2c8d0"
  cobalt: "#0057b8"
  cobalt-deep: "#003e85"
  cobalt-tint: "#e6f0fa"
  cobalt-soft: "#f0f6fc"
  signal-vermilion: "#d9381e"
  signal-vermilion-deep: "#a32410"
  signal-vermilion-tint: "#fceae6"
  signal-vermilion-soft: "#fef4f2"
  ramp-0: "#f2f4f7"
  ramp-1: "#d4e4f7"
  ramp-2: "#7aaee8"
  ramp-3: "#1a63b8"
  ramp-4: "#0b356b"
  lab-teal: "#007a6c"
  lab-violet: "#6a3d9a"
typography:
  display:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "clamp(24px, 2.5vw, 30px)"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "clamp(21px, 2.2vw, 26px)"
    fontWeight: 800
    lineHeight: 1.16
    letterSpacing: "-0.022em"
  title:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.22
    letterSpacing: "-0.012em"
  body:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  prose:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "14.5px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Archivo, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "11px"
    fontWeight: 800
    letterSpacing: "0.06em"
  mono-kpi:
    fontFamily: "Chivo Mono, ui-monospace, Cascadia Mono, Consolas, monospace"
    fontSize: "38px"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.04em"
    fontFeature: "tnum"
  mono-data:
    fontFamily: "Chivo Mono, ui-monospace, Cascadia Mono, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 600
    fontFeature: "tnum"
rounded:
  xs: "0px"
  sm: "2px"
  md: "2px"
spacing:
  shell-max: "1440px"
  pad-x: "28px"
  overhead-h: "60px"
  section-y: "32px"
  rail-w: "300px"
  control-gap: "6px"
components:
  button-default:
    backgroundColor: "{colors.optical-white}"
    textColor: "{colors.sign-black}"
    rounded: "{rounded.xs}"
    padding: "6px 12px"
  button-primary:
    backgroundColor: "{colors.sign-black}"
    textColor: "{colors.sign-yellow}"
    rounded: "{rounded.xs}"
    padding: "6px 12px"
  button-small:
    backgroundColor: "{colors.optical-white}"
    textColor: "{colors.sign-black}"
    rounded: "{rounded.xs}"
    padding: "4px 10px"
  gate-code-tag:
    backgroundColor: "{colors.sign-black}"
    textColor: "{colors.sign-yellow}"
    rounded: "{rounded.xs}"
    padding: "3px 8px"
  overhead-bar:
    backgroundColor: "{colors.sign-yellow}"
    textColor: "{colors.sign-black}"
    height: "60px"
    padding: "8px 28px"
  dark-filter-strip:
    backgroundColor: "{colors.sign-black}"
    textColor: "{colors.optical-white}"
    padding: "10px 28px"
  side-stat-yellow:
    backgroundColor: "{colors.sign-yellow}"
    textColor: "{colors.sign-black}"
    padding: "16px 20px"
  badge-closed:
    backgroundColor: "{colors.cobalt-tint}"
    textColor: "{colors.cobalt-deep}"
    rounded: "{rounded.xs}"
    padding: "2px 6px"
  badge-open:
    backgroundColor: "{colors.signal-vermilion-tint}"
    textColor: "{colors.signal-vermilion-deep}"
    rounded: "{rounded.xs}"
    padding: "2px 6px"
  tooltip:
    backgroundColor: "{colors.sign-black}"
    textColor: "{colors.optical-white}"
    rounded: "{rounded.xs}"
    padding: "12px 14px"
---

# Design System: FrontierLens & Plan Advisor

## Overview

**Creative North Star: "Terminal Signage"**

FrontierLens and Plan Advisor borrow the discipline of international airport overhead wayfinding: bold yellow navigation bands that stay legible from the back row of a lecture hall, matte black control strips housing crisp inset code chips, and stark white data canvases built for daylight and 16:9 classroom projection. The system replaces cream-paper editorial blog layouts, serif headlines, and 4-box SaaS KPI templates with an immediate chart-first workbench.

Every color earns a single functional job. Schiphol Yellow belongs strictly to wayfinding bars, active dark-strip toggles, highlight lead blocks, and focus callouts. Cobalt encodes closed-weight US frontier models, Signal Vermilion encodes open-weight challenger models, and Sign Black anchors every structural border, inset score badge, and tooltip surface.

**Key Characteristics:**
- Committed `60px` Schiphol Yellow (`#f5c400`) overhead bar paired with a matte Sign Black (`#111214`) filter strip and `1fr 300px` hero workbench putting the live Pareto plot above the fold.
- Stark Optical White (`#ffffff`) working canvas and Surface Gray (`#f2f3f5`) telemetry rail separated by crisp `2px` and `3px` Sign Black rules.
- Grotesque-plus-mono pairing (`Archivo` `500–800` + `Chivo Mono` `500–600` tabular figures) designed for rapid scanning at desktop and classroom-projection distances.
- Colorblind-safe Cobalt (`#0057b8`) circles vs. Signal Vermilion (`#d9381e`) rotated diamonds with diagonal hatching for missing data (`— ≠ 0%`).

## Colors

A daylight-first, ultra-high-contrast palette where signage yellow guides navigation, stark black builds structure, and cobalt-vs-vermilion encodes model weight class.

### Primary
- **Sign Yellow** (`#f5c400`): Overhead navigation bar, active dark-strip segmented buttons, lead Peak ECI telemetry block, sorted matrix column headers, and primary CTA text on Sign Black. Paired with **Sign Yellow Tint** (`#fff6cc`) for offline/EDU/selection banners, **Sign Yellow Ink** (`#6e5200`) for accessible text on light grounds, and **Sign Yellow Deep** (`#b88a00`) for EU chart strokes.

### Secondary
- **Cobalt** (`#0057b8`): Encodes USA and closed-weight frontier models, closed Pareto board score badges, and focus outlines (`2px solid #0057b8`). Paired with **Cobalt Deep** (`#003e85`) for text on tints, **Cobalt Tint** (`#e6f0fa`) for closed badges, and **Cobalt Soft** (`#f0f6fc`) for subtle fills.

### Tertiary
- **Signal Vermilion** (`#d9381e`): Encodes China and open-weight challenger models and open Pareto board score badges. Paired with **Signal Vermilion Deep** (`#a32410`) for accessible text on white, **Signal Vermilion Tint** (`#fceae6`) for open badges, and **Signal Vermilion Soft** (`#fef4f2`) for subtle fills.

### Neutral
- **Optical White** (`#ffffff`): Primary chart canvas, workspace bands, and button fills.
- **Surface Gray** (`#f2f3f5`): Right-hand telemetry rail, alternating tinted sections, sticky matrix headers, and detail drawers.
- **Sign Black** (`#111214`): Dark filter strip, table headers on Radar, footer ground, inset gate marks, tooltip background, and primary structural borders (`2px–3px`).
- **Panel Frame** (`#1a1d21`): Dark-strip button fills and secondary dark control states.
- **Divider Gray** (`#d5d9de`): Internal row dividers and subtle borders inside plates.
- **Rule Gray** (`#8f969e`): Dashed absent-strip dividers and inactive chip outlines.
- **Ink Secondary** (`#3d4248`): Prose summaries, subtitles, and metadata captions (exceeds 9:1 on white).
- **Ink Muted** (`#555c65`): Secondary telemetry and non-essential hints.
- **Dot Muted** (`#c2c8d0`): Dominated scatter points outside the Pareto frontier.

### Sequential Matrix Ramp
Cool cobalt-slate scale for heatmap cells from lowest to column-best:
- **Ramp 0** (`#f2f4f7`) → **Ramp 1** (`#d4e4f7`) → **Ramp 2** (`#7aaee8`) → **Ramp 3** (`#1a63b8`) → **Ramp 4** (`#0b356b`).

### Named Rules
**The Wayfinding Yellow Rule.** Reserve Schiphol Yellow (`#f5c400`) strictly for navigation overhead bars, active selections, the single lead stat block, and callout banners — never flood data plots or prose paragraphs with yellow.

**The Chart-First Viewport Rule.** On load, the live primary visualization (Pareto plot on FrontierLens, interactive Plan Picker on Plan Advisor) must occupy the first `1280×800` viewport immediately beneath the overhead bar and dark control strip.

**The Hatched-Gap Rule.** Missing benchmark scores and absent superpowers always render with a `-45deg` diagonal hatch and explicit `—` or `0` count (`missing ≠ 0%`).

## Typography

**Display & Body Font:** `Archivo` (fallback `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`) for authoritative, compact grotesque headlines (`700–800`) and legible daylight UI text (`400–600`).
**Numeric & Code Font:** `Chivo Mono` (fallback `ui-monospace, 'Cascadia Mono', Consolas, monospace`) reserved exclusively for tabular numeric telemetry, KPIs, matrix cells, API prices, gate marks, and live status chips.

### Hierarchy
- **Display** (`Archivo`, weight `800`, `clamp(24px, 2.5vw, 30px)`, line-height `1.1`, tracking `-0.025em`): Hero chart and Plan Picker titles.
- **Headline** (`Archivo`, weight `800`, `clamp(21px, 2.2vw, 26px)`, line-height `1.16`, tracking `-0.022em`): Major section headings beside `[02]`–`[05]` gate tags.
- **Title** (`Archivo`, weight `700`, `16px`, line-height `1.22`, tracking `-0.012em`): Compact card, panel, and sub-section headings.
- **Prose** (`Archivo`, weight `400`, `14.5px`, line-height `1.65`, max measure `60ch`): Analytical summary paragraphs.
- **Body** (`Archivo`, weight `400–700`, `14px` base / `12.5px` dense tables, line-height `1.5`): Controls, lists, footnotes, and tables.
- **Label** (`Archivo`, weight `800`, `11px`, uppercase, tracking `0.06em`): Dark-strip filter labels, telemetry tags, and board headers.
- **Mono KPI** (`Chivo Mono`, weight `600`, `38px`, line-height `1.02`, tracking `-0.04em`, `tabular-nums`): Side telemetry board headline numbers (`28px` on Advisor inline rail).
- **Mono Data** (`Chivo Mono`, weight `600`, `11.5px–12.5px`, `tabular-nums`): Matrix cells, prices, percentages, and Pareto board score chips.

### Named Rules
**The Projector Legibility Rule.** Maintain ≥ `12px` across SVG ticks, labels, and compact metadata, with `Archivo` bold/extrabold headings and ≥ `4.5:1` contrast so every figure reads from the back row of a lit classroom.

## Layout

Full-bleed `1440px` centered wayfinding shell on `#e5e8ec` outer backdrop:
- **Overhead Bar:** `60px` Schiphol Yellow navigation band (`padding: 8px 28px`, `border-bottom: 3px solid #111214`).
- **Dark Control Strip:** Matte Sign Black primary filter band (`padding: 10px 28px`), with optional collapsible `.controls-secondary` drawer directly below.
- **Hero Workbench:** Asymmetric `minmax(0, 1fr) 300px` split putting the live Pareto plot on the left and the Surface Gray telemetry rail (Peak ECI yellow block, Open Efficiency, USA+China Share, clickable Pareto Board, `OPEN MATRIX →` CTA) on the right. Collapses to `1fr` at `≤ 1080px`.
- **Below-the-Fold Bands:** Full-width `32px 28px` alternating Optical White and Surface Gray sections separated by crisp `2px solid #111214` rules, closing with a matte Sign Black footer (`#111214` ground, `#f5c400` links).
- **Plan Advisor Grid:** `1fr` interactive Plan Picker opening above the fold, followed by the 4-column telemetry rail (`2×2` at `≤ 1080px`, `1` col at `≤ 640px`), Quota Burn chart, Plans Matrix, Summary band, and 80/20 Strategy diagram.

## Elevation & Depth

Strictly **flat signage planes** with crisp ink-rule borders (`1.5px`, `2px`, `3px`) instead of shadows or frosted glass.

### Shadow Vocabulary
- **No resting shadows:** Overhead bar, filter strip, telemetry blocks, matrix, plates, buttons, and chips carry `box-shadow: none`.
- **Tooltip lift** (`0 10px 28px rgba(17, 18, 20, 0.28)`): Exclusive to `.floating-tooltip` hover overlays (`z-index: 60`) with a `4px solid #f5c400` top edge.
- **Inset matrix highlights** (`inset 0 0 0 2px #111214` on column leaders; `inset 0 2px 0 #111214, inset 0 -2px 0 #111214` on selected rows): Zero-blur framing that preserves exact table geometry.

### Named Rules
**The Sign-Rule Border Rule.** Frame structural regions with sharp `2px–3px` Sign Black rules (`0px–2px` corners) rather than ambient shadows, tinted halos, or rounded SaaS cards.

## Shapes

Architectural square-cut sign geometry:
- **Zero radius (`0px`):** Buttons, segmented switches, gate marks, badges, matrix heatboxes, inputs, tooltips, and data plates.
- **Small radius (`2px`):** Reserved for minor subtle tokens.
- **Redundant geometric encoding:** Closed-weight/USA uses Cobalt circles; open-weight/China uses Signal Vermilion rotated diamonds; missing cells use `-45deg` diagonal hatching.
- **Focus rings:** Crisp `2px solid #0057b8` outline with `2px` offset on `:focus-visible`.

## Components

- **Overhead Wayfinding Bar (`.overhead-bar`):** `60px` Schiphol Yellow top bar carrying the `[FL]` / `[PA]` black monogram square, uppercase numbered nav links (active black fill + yellow text), `LIVE` black inset chip, `Sync` button, `EST | ENG` switch, and `CVI` report link.
- **Dark Filter Strip (`.dark-filter-strip`):** Matte Sign Black primary control bar housing `Y-Axis`, `Weights`, `Region`, `Options (7) ▾` disclosure toggle, and `Reset` button (active selections fill `#f5c400` with `#111214` text).
- **Telemetry Side Board (`.hero-side-board`):** `300px` Surface Gray right rail stacking a Schiphol Yellow lead metric (`38px` `Chivo Mono`), two crisp clickable metric blocks, the 4-row **Pareto Board** (solid Cobalt/Vermilion score chips), and a full-width Sign Black CTA (`#f5c400` text).
- **Buttons (`.btn`, `.btn-primary`, `.btn-sm`):** `0px` radius, `1.5px–2px` Sign Black border, `Archivo` bold text; hover fills `#f5c400`; primary fills `#111214` with `#f5c400` text.
- **Segmented Controls (`.segmented`, `.seg-btn`):** Joined sharp-cornered toggles adapting cleanly to yellow overhead, dark control strip, and white workspace surfaces.
- **Provider & Recommender Chips (`.provider-chip`, `.rec-chip`):** `1.5px` bordered toggle buttons; active states invert to Sign Black with `#f5c400` indicators.
- **Matrix & Radar Tables (`.matrix-table`, `.data-table`):** Sticky `Model / Lab` column (`left: 0`), `2px solid #111214` borders, cool cobalt-slate sequential heatboxes, yellow sorted column headers, diagonal-hatched missing cells (`— ≠ 0%`), and Sign Black header strip on Radar tables.
- **Floating Tooltip (`.floating-tooltip`):** Matte Sign Black overlay capped with a `4px` Schiphol Yellow rule and aligned `Chivo Mono` key-value grid.

## Do's and Don'ts

### Do:
- **Do** open both FrontierLens and Plan Advisor directly into their primary interactive visualization (`Pareto plot` / `Plan Picker`) inside the first `1280×800` viewport.
- **Do** use `Schiphol Yellow` (`#f5c400`) strictly for navigation bands, active control toggles, the single lead telemetry block, and focus callouts.
- **Do** pair `Cobalt` (`#0057b8`) circles and `Signal Vermilion` (`#d9381e`) diamonds with `2px solid #111214` rules for unmistakable classroom-projector contrast.
- **Do** render every numeric value, score, price, and gate code in `Chivo Mono` with `font-variant-numeric: tabular-nums`.
- **Do** keep missing data cells hatched (`-45deg`) with explicit `—` or `0` labels (`missing ≠ 0%`).

### Don't:
- **Don't** reintroduce warm cream/beige grounds (`#f6f4ef`), serif display faces (`Newsreader`), or long prose walls above the primary chart.
- **Don't** wrap metrics or narrative sections inside shadowed rounded white SaaS cards (`border-radius > 2px`).
- **Don't** flood large chart areas, prose blocks, or table rows with full-strength yellow.
- **Don't** ship small gray low-contrast text (`< 4.5:1`) or micro-copy below `11px` on functional UI labels.
- **Don't** use monospace (`Chivo Mono`) as costume on long prose paragraphs; reserve it strictly for data, prices, codes, and telemetry.
