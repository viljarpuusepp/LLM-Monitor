# Oral Defense Prep Notes — FrontierLens (LTAT.02.008)

> Total exam length: ~15 minutes (~3 min presentation + ~12 min Q&A).
> Remember from the PDF: keep the Seletuskiri handy, speak without reading from paper, and know your **data source** and **one-sentence main takeaway** by heart.

## One-Sentence Takeaway (memorize)
> "Two superpowers — the USA (66%, mostly closed-weight) and China (28%, mostly open-weight) — produce 94% of audited frontier LLMs, Europe leans on Mistral AI (5%), and Russia and India have zero models in Epoch AI ECI — while open-weight challengers reach ~92% of peak capability at roughly 1% of the cost."

## Data Sources (memorize)
- **Epoch AI** `benchmark_data.zip` (CC-BY-4.0) — IRT-calibrated ECI index + 8 benchmarks
- **OpenRouter** `/api/v1/models` — live token pricing & newly released models (CORS, zero auth)
- **Models.dev** `/api.json` — fallback pricing metadata

---

## 3-Minute Presentation Script

### 1. Hook (~30 s)
- Open the live dashboard on the big screen.
- Start with a sharp question: *"If the smartest AI model costs $16 per million tokens, how much do you actually lose by paying twelve cents instead?"*
- Context: *"To answer this objectively and keep up with weekly launches, I built FrontierLens — an automated observatory combining Epoch AI benchmarks with live API pricing for 273 models, 192 with verified prices."*

### 2. Data Story (~2 min)
- **Point to KPI strip & Pareto Chart (Part 1):**
  - *"Notice the X-axis is logarithmic — from $0.03 to over $20 per million blended tokens."*
  - *"In Pareto Story mode, dominated models fade into grey so your eye lands immediately on the efficient frontier — and switching Color to 'By Superpower' shows US closed models clustered top-right while Chinese and European open models dominate the value frontier."*
  - *"At the top right, the US closed-weight frontier peaks at ECI 174.7 ($16/1M). Follow the curve down-left: the top open-weight Pareto star achieves ~92% of that ECI score at roughly 130× lower cost."*
  - **Scroll to Superpower Balance (02):**
  - *"The half-year timeline tells the geopolitical race clearly: USA and China produce 94% of audited frontier models — with China narrowing the ECI gap while releasing 81% open-weight at ~5× lower median API prices. Europe relies almost entirely on France's Mistral AI (including the joint Mistral–Nvidia release), UAE stopped at 2023 Falcon models, and both India and Russia show zero audited models in Epoch AI ECI."*
  - Click a flagship or Pareto star to cross-highlight it in the Matrix.
- **Scroll to Benchmark Matrix (Part 2 / 03):**
  - *"If you stopped at the single ECI score, you'd miss specialist trade-offs. Try the 'Superpower Leaders' cohort to compare top US, Chinese, and European models head-to-head."*
  - Toggle **% of Column Best** vs **Raw Accuracy (%)**.
  - *"Normalized to the column leader, you can immediately see where cheaper models match the frontier versus where hard research-math or agentic benchmarks still separate the top closed labs."*
  - Point out hatched `—` cells: *"Missing evaluations are hatched, never imputed as zero."*
- **Briefly show Pipeline Diagram & New Releases Radar (Part 4):**
  - *"Every morning GitHub Actions refreshes the verified dataset, and the browser syncs live with OpenRouter so brand-new releases appear automatically with a 'Pending ECI' badge."*

### 3. Closing Thought (~30 s)
- *"The takeaway isn't 'always buy the cheapest model' or 'always pay for the #1 model'. It's to use the Pareto frontier to narrow your budget tier, then use the benchmark matrix to match specialist strengths to your actual task."*

---

## Q&A Cheat Sheet (6 Exam Themes from Page 2)

1. **Data (`Andmed`)**
   - *Blended price*: `(3 × Input + 1 × Output) / 4` (standard industry 3:1 input-to-output convention; switchable to pure Input or Output on the chart).
   - *Cleaning*: Excluded `:free`, `:batch`, `:tee`, `:nitro`, and `~` alias SKUs from OpenRouter paid price matching; multi-tier name normalization strips provider prefixes, `(preview)`, and date stamps (`1017`, `0813`).
   - *Missingness*: Unevaluated benchmarks stay `null` and render with diagonal hatching + `—`.

2. **Visualization Method (`Visualiseerimismeetod`)**
   - *Why log scatter + Pareto?* Price spans ~3 orders of magnitude; linear scale crushes cheap models together. Pareto highlights non-dominated choices directly.
   - *Why Matrix instead of Radar or World Map?* Radar charts become illegible above 4 models and distort area by axis order. A world map collapses almost all frontier labs into USA and China, hiding actual model trade-offs.

3. **Visual Communication (`Visuaalne kommunikatsioon`)**
   - *STWD decluttering*: Muted `#CBD5E1` non-frontier dots, horizontal gridlines only, direct collision-free callout labels instead of cluttered legends, action-oriented headline stating the takeaway directly.

4. **Visual Identity (`Visuaalne identiteet`)**
   - *Anti-slop broadsheet CVI*: Warm archival paper (`#F6F4EF`), crisp white figure plates strictly for data visuals (`#FFFFFF`), 3 semantic colorblind-safe accents (Prussian Navy `#1D4E89` USA/closed, Editorial Vermilion `#C84B31` China/open, Ochre Brass `#B57C14` EU/highlight), redundant shape+color (circle=closed, diamond=open), paired editorial typography (`Newsreader` headlines, `IBM Plex Sans` body, `IBM Plex Mono` tabular figures), and asymmetric layout hierarchy instead of generic SaaS rounded card boxes.

5. **Interpretation & Limitations (`Tulemuste tõlgendamine`)**
   - Non-zero Y-axis on Pareto scatter is documented clearly in the footnote (acceptable for scatter plots showing active range).
   - API aggregator pricing reflects OpenRouter/Models.dev list prices, not private enterprise discounts.
   - Benchmark lag: newly released API models appear immediately in the New Releases Radar as *Awaiting ECI* until independent evaluations are published.

6. **Reflection (`Refleksioon`)**
   - *Next step for a different audience:* For business managers, add an interactive workload calculator (monthly tokens + latency budget → total monthly bill); for researchers, add latency/throughput (tokens/sec) and historical price-deflation time series.
