# FrontierLens — LLM Capability & Cost Monitor

Automated interactive dashboard for **UT LTAT.02.008 Andmete visualiseerimine** tracking standardized LLM intelligence benchmarks (Epoch AI ECI), 8-domain specialist performance, and live API token prices — with automatic inclusion of newly released models.

## What's Inside

- **Interactive Dashboard (`index.html`)** — English UI featuring:
  - KPI strip & 100–250 word executive summary
  - **Part 1 (STWD Chart):** Log-scale Capability vs. Price Pareto scatter plot with dynamic headline, redundant color+shape encoding, direct collision-free callout annotations, filters, and price-metric toggles
  - **Part 2 (Matrix):** Cross-linked Models × 8 Benchmarks heatmap with raw vs. `% of Column Best` normalization, sorting, cohort switching, and hatched missing-data cells (`— ≠ 0%`)
  - **Part 4 (Supporting Elements):** Automated 4-stage ETL architecture diagram, live New Releases Radar, searchable catalog, and CSV export
- **Estonian Explanatory Report & CVI Style Guide (`public/seletuskiri.html`)** — Visually designed CVI sheet (color swatches, typography specimens, SVG icons, encoding legend), rationale, rejected alternatives, and data source citations. Ready to print to PDF via the built-in button.
- **Zero-Dependency Python ETL (`scripts/update_data.py`)** — Fetches live data from:
  - [Epoch AI Capabilities & Benchmarking Hub](https://epoch.ai/benchmarks) (CC-BY-4.0)
  - [OpenRouter Public Models API](https://openrouter.ai/api/v1/models) (also synced live in the browser)
  - [Models.dev API](https://models.dev/api.json) (fallback pricing)
- **Daily Automation (`.github/workflows/deploy.yml`)** — Rebuilds and deploys to GitHub Pages every day at 06:00 UTC.
- **Oral Exam Notes (`ORAL_DEFENSE_NOTES.md`)** — 3-minute presentation script and Q&A guide covering all 6 oral exam themes.

## Local Development

```bash
# 1. Refresh live dataset (optional — snapshot is already included)
python scripts/update_data.py

# 2. Install frontend dependencies
npm install

# 3. Start local dev server
npm run dev

# 4. Production build (outputs to dist/)
npm run build
```

## Deploying for a Live Submission Link

### Option A: GitHub Pages (Recommended — includes daily auto-update)
1. Push this folder to a public GitHub repository.
2. Open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) builds and deploys `dist/` automatically on push and daily at `06:00 UTC`.

### Option B: Vercel
1. Import the GitHub repository in Vercel (framework preset: **Vite**).
2. Output directory: `dist`, build command: `npm run build`.

## Preparing the Courses Submission (`961250.zip`)

1. Confirm author details (**Viljar Puusepp**, matriklinumber **961250**) are up to date in `public/seletuskiri.html` and `public/seletuskiri-advisor.html`.
2. Optionally print `seletuskiri.html` and `seletuskiri-advisor.html` to PDF via browser **Print → Save as PDF**.
3. Zip the project (excluding `node_modules/`), naming the file `961250.zip`.
4. Submit both the live URL and the ZIP file on Courses.
