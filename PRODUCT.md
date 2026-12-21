# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** Viljar Puusepp — ongoing personal and internal monitoring of LLM benchmarks, token pricing, newly released models, consumer subscription plans, and quota burn rates.
- **Secondary:** University of Tartu course peers and lecturer for **LTAT.02.008 Andmete visualiseerimine**, evaluating the live dashboard, data storytelling, explanatory reports (Seletuskiri), and 15-minute oral exam defense.

## Product Purpose

An equal dual-surface web product that turns fragmented AI benchmark and pricing data into clear, auditable decisions:

1. **FrontierLens (`index.html`)** — monitors standardized global and Estonian LLM capabilities, API pricing, Pareto efficiency, new model releases, and geopolitical balance (USA, China, EU, UAE, and absent audited powers).
2. **Plan Advisor (`advisor.html`)** — answers which free or paid LLM plan (including Student / EDU offers) fits a user's needs and which model inside a plan avoids burning through usage limits too quickly.

Success means both surfaces stay understandable without verbal explanation, refresh model data automatically without API keys, and support quick, evidence-backed decisions on desktop and on a 16:9 classroom projector.

## Positioning

Unlike static leaderboard snapshots or single-provider pricing pages, this dual product pairs multi-source automated benchmarking (Epoch AI ECI + OpenRouter + Models.dev + Estonian **EKI Keelemudelite mõõdupuu**) directly with an interactive subscription, EDU-eligibility, and reasoning-effort (`Light / Medium / High`) quota-burn advisor in both Estonian and English.

## Operating Context

- **Live deployment:** GitHub Pages (`https://viljarpuusepp.github.io/LLM-Monitor/`) rebuilt daily at `06:00 UTC` via `.github/workflows/deploy.yml`, supplemented by live browser-side OpenRouter API sync with offline JSON fallback.
- **Course presentation & submission:** Presented live on a 16:9 classroom projector (3-minute story + 12-minute Q&A) and submitted as a live URL plus `961250.zip` alongside visual Seletuskiri documents (`public/seletuskiri.html` and `public/seletuskiri-advisor.html`, printable to PDF).
- **Maintenance split:** Benchmark scores, token prices, and new model releases update automatically; consumer subscription pricing, EDU deadlines (`src/advisor/data/plans.ts`), editorial prose framing, and Seletuskiri reports are manually curated and dated.

## Capabilities and Constraints

- **Architecture:** Multi-page Vite + React + TypeScript static site (`index.html`, `advisor.html`, `base: './'`) with shared `EST | ENG` language switcher (`src/i18n/lang.tsx`, persisted via `localStorage` and `?lang=et|en`).
- **Automated zero-key ETL (`scripts/update_data.py`):** Fetches Epoch AI (`benchmark_data.zip`, CC-BY-4.0), OpenRouter (`api/v1/models`), Models.dev (`api.json`), and EKI Mõõdupuu (`summary.csv` from `keeleinstituut/leaderboard-data-ui`).
- **Data integrity invariants:** Never fabricate unpublished benchmark scores, chat soft caps, or token prices. Missing matrix cells render explicitly as missing (`— ≠ 0%`), quota burn uses a disclosed 3:1 blended API price proxy (plus output-token reasoning-effort multipliers for Light / Medium / High), and video-only models (`Muse Video 2`, `$0.08/sec`) stay in the modality matrix rather than the text-ECI axis.
- **Role-based filtering:** In **Tavakasutaja** (Standard) mode, Student / EDU plans, the EDU matrix column, EDU filter chip, and EDU recommendations must be completely excluded.
- **Course rubric & projection constraints:** Both `ExecutiveSummary` and `AdvisorSummary` must stay within **100–250 words** in both English and Estonian; layouts and charts must remain highly legible on a **16:9 classroom projector**.
- **Undecided / future scope:** Editorial summary sentences that describe static counts/facts (such as zero audited ECI models for Russia and India) are currently curated rather than fully templated for future geopolitical shifts.

## Brand Commitments

- **Product names:** `FrontierLens` and `Plan Advisor` (`Milline LLM valida?` / `Which LLM Should You Choose?`).
- **Author & attribution:** `Viljar Puusepp (961250)`, University of Tartu `LTAT.02.008` (2026).
- **Voice:** Direct, analytical, evidence-first bilingual (`EST | ENG`) tone — no promotional hype or invented claims.
- **Existing visual commitment:** Preserves the established editorial CVI defined in `src/styles/cvi.css` and documented in `public/seletuskiri.html` and `public/seletuskiri-advisor.html` (do not document or alter tokens inside PRODUCT.md).

## Evidence on Hand

- `src/data/models.json` & `public/data/models.json` — generated live snapshot (ECI models, benchmarks incl. `eki_et`, OpenRouter/Models.dev prices, recent releases).
- `data/llm_monitor_dataset.csv` — flat exported dataset matching the JSON snapshot.
- `src/advisor/data/plans.ts` & `src/advisor/data/planTranslations.ts` — curated plan, pricing, EDU, and bilingual feature dataset (verified Dec 2026).
- `Projekti_juhend_2026_dets.pdf` — official LTAT.02.008 project brief and grading rubric.
- `public/seletuskiri.html` & `public/seletuskiri-advisor.html` — Estonian visual CVI sheets, rationale, rejected alternatives, and source citations.
- `ORAL_DEFENSE_NOTES.md` — 3-minute presentation script and oral exam Q&A notes.
- **Explicit absences (do not fabricate):** Unpublished provider soft caps / exact 5-hour message limits; text-ECI score for video-only models such as `Muse Video 2`; audited ECI entries for Russia and India (currently `0`).

## Product Principles

1. **Verifiable data over synthetic completeness** — show explicit gaps (`— ≠ 0%`) and disclosed proxies rather than guessing missing scores or soft caps.
2. **Equal dual-job clarity** — treat market/geopolitical observation (`FrontierLens`) and practical plan/quota choice (`Plan Advisor`) as complementary first-class surfaces.
3. **Projector-first legibility (16:9)** — prioritize clear visual hierarchy, direct annotation, and uncluttered reading from across a classroom.
4. **Honest automation boundaries** — automate API-backed metrics daily, while clearly dating manually curated consumer plan prices and editorial text.
5. **True bilingual parity** — maintain equivalent meaning, filters, and rubric-compliant concise summaries in both Estonian and English.
