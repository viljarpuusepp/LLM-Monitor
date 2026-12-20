import React, { useCallback, useEffect, useMemo, useState } from 'react';
import rawSnapshot from './data/models.json';
import type { LiveSyncState, MonitorDataset, OpenRouterApiModel, RegionBloc } from './types/llm';
import { pick, useLanguage } from './i18n/lang';
import {
  computeStoryMetrics,
  computeSuperpowerSummaries,
  mergeLiveOpenRouter,
} from './utils/analytics';
import { formatDateFull } from './utils/format';
import { Header } from './components/Header';
import { KpiStrip } from './components/KpiStrip';
import { ExecutiveSummary } from './components/ExecutiveSummary';
import { ParetoChart } from './components/ParetoChart';
import { SuperpowerBalance } from './components/SuperpowerBalance';
import { BenchmarkMatrix } from './components/BenchmarkMatrix';
import { PipelineDiagram } from './components/PipelineDiagram';
import { NewModelsRadar } from './components/NewModelsRadar';

const bundledDataset = rawSnapshot as unknown as MonitorDataset;
const OPENROUTER_LIVE_URL = 'https://openrouter.ai/api/v1/models';

export const App: React.FC = () => {
  const [lang, setLang] = useLanguage('en');
  const [dataset, setDataset] = useState<MonitorDataset>(bundledDataset);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [blocFilter, setBlocFilter] = useState<'all' | Exclude<RegionBloc, 'Unattributed'>>('all');
  const [syncState, setSyncState] = useState<LiveSyncState>({
    status: 'snapshot',
    lastSyncAt: bundledDataset.generatedAt,
    liveModelsSeen: bundledDataset.counts.openRouterCatalogTotal,
    pricesUpdated: 0,
    newModelsDiscovered: 0,
    message: `Loaded bundled snapshot generated on ${formatDateFull(bundledDataset.generatedAt)}`,
  });

  const runLiveSync = useCallback(async () => {
    setSyncState((prev) => ({
      ...prev,
      status: 'syncing',
      message: 'Contacting OpenRouter public API…',
    }));

    let base = dataset;
    // 1. Try refreshing static daily-updated snapshot if served over HTTP(S)
    if (window.location.protocol.startsWith('http')) {
      try {
        const snapResp = await fetch('./data/models.json', { cache: 'no-store' });
        if (snapResp.ok) {
          const freshSnap = (await snapResp.json()) as MonitorDataset;
          if (Array.isArray(freshSnap.models) && freshSnap.models.length > 0) {
            base = freshSnap;
          }
        }
      } catch {
        // Fallback silently to bundled snapshot
      }
    }

    // 2. Fetch live OpenRouter catalog directly in browser (CORS-enabled, zero auth)
    try {
      const orResp = await fetch(OPENROUTER_LIVE_URL, {
        headers: { Accept: 'application/json' },
      });
      if (!orResp.ok) throw new Error(`HTTP ${orResp.status}`);
      const json = (await orResp.json()) as { data?: OpenRouterApiModel[] };
      if (!Array.isArray(json.data) || json.data.length === 0) {
        throw new Error('Unexpected API payload');
      }
      const merged = mergeLiveOpenRouter(base, json.data);
      setDataset(merged.dataset);
      setSyncState({
        status: 'live',
        lastSyncAt: new Date().toISOString(),
        liveModelsSeen: merged.liveModelsSeen,
        pricesUpdated: merged.pricesUpdated,
        newModelsDiscovered: merged.newModelsDiscovered,
        message: `Live OpenRouter sync OK • ${merged.liveModelsSeen} models checked • ${merged.pricesUpdated} prices updated • ${merged.newModelsDiscovered} new listings`,
      });
    } catch {
      setDataset(base);
      setSyncState({
        status: 'offline',
        lastSyncAt: base.generatedAt,
        liveModelsSeen: base.counts.openRouterCatalogTotal,
        pricesUpdated: 0,
        newModelsDiscovered: 0,
        message: `Could not reach live API — showing verified offline snapshot (${formatDateFull(base.generatedAt)})`,
      });
    }
  }, [dataset]);

  // Run one automatic live refresh on initial mount (gracefully falls back offline)
  useEffect(() => {
    void runLiveSync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const storyMetrics = useMemo(
    () =>
      computeStoryMetrics(
        dataset.models,
        dataset.recentOpenRouterModels,
        dataset.latestReleaseDate
      ),
    [dataset]
  );

  const superpowerSummary = useMemo(
    () => computeSuperpowerSummaries(dataset.models),
    [dataset.models]
  );
  const usaSharePct = superpowerSummary.blocs.find((b) => b.bloc === 'USA')?.sharePct ?? 0;
  const chinaSharePct = superpowerSummary.blocs.find((b) => b.bloc === 'China')?.sharePct ?? 0;
  const euSharePct = superpowerSummary.blocs.find((b) => b.bloc === 'EU / Europe')?.sharePct ?? 0;

  const localizedHeadline =
    storyMetrics.frontierLeader && storyMetrics.topOpenValue && storyMetrics.costSavingsMultiplier >= 2
      ? pick(
          lang,
          storyMetrics.headline,
          `Avatud kaaludega mudelid annavad ${storyMetrics.openShareOfFrontierPct.toFixed(0)}% tipptasemest ${storyMetrics.costSavingsMultiplier >= 10 ? `${Math.round(storyMetrics.costSavingsMultiplier)}×` : `${storyMetrics.costSavingsMultiplier.toFixed(1)}×`} odavamalt`
        )
      : pick(lang, storyMetrics.headline, 'Võimekus kasvab API tokenihinnaga logaritmiliselt');

  const localizedSubheadline =
    storyMetrics.frontierLeader && storyMetrics.topOpenValue
      ? pick(
          lang,
          storyMetrics.subheadline,
          `${storyMetrics.topOpenValue.name} saavutab ECI ${storyMetrics.topOpenValue.eci.toFixed(1)} hinnaga $${(storyMetrics.topOpenValue.blendedPricePer1M ?? 0).toFixed(2)}/1M vs ${storyMetrics.frontierLeader.name} ECI ${storyMetrics.frontierLeader.eci.toFixed(1)} ($${(storyMetrics.frontierLeader.blendedPricePer1M ?? 0).toFixed(2)}/1M).`
        )
      : pick(
          lang,
          storyMetrics.subheadline,
          'Võrdle Epoch AI ECI skoori 3:1 segahinnaga (USD / 1M tokenit).'
        );

  return (
    <div className="app-shell">
      <Header
        lang={lang}
        onLangChange={setLang}
        generatedAt={dataset.generatedAt}
        syncState={syncState}
        onSync={() => void runLiveSync()}
      />

      <main>
        <KpiStrip
          lang={lang}
          metrics={storyMetrics}
          counts={dataset.counts}
          latestReleaseDate={dataset.latestReleaseDate}
          usaSharePct={usaSharePct}
          chinaSharePct={chinaSharePct}
          euSharePct={euSharePct}
        />

        <ExecutiveSummary
          lang={lang}
          metrics={storyMetrics}
          counts={dataset.counts}
          usChinaSharePct={superpowerSummary.usChinaSharePct}
          usaSharePct={usaSharePct}
          chinaSharePct={chinaSharePct}
          euSharePct={euSharePct}
        />

        <ParetoChart
          lang={lang}
          models={dataset.models}
          latestReleaseDate={dataset.latestReleaseDate}
          selectedModelId={selectedModelId}
          onSelectModel={(id) => setSelectedModelId((prev) => (prev === id ? null : id))}
          blocFilter={blocFilter}
          onBlocFilterChange={setBlocFilter}
          storyHeadline={localizedHeadline}
          storySubheadline={localizedSubheadline}
        />

        <SuperpowerBalance
          lang={lang}
          models={dataset.models}
          activeBlocFilter={blocFilter}
          onBlocFilterChange={setBlocFilter}
          onSelectModel={setSelectedModelId}
        />

        <BenchmarkMatrix
          lang={lang}
          models={dataset.models}
          benchmarks={dataset.benchmarks}
          selectedModelId={selectedModelId}
          onSelectModel={setSelectedModelId}
        />

        <PipelineDiagram lang={lang} />

        <NewModelsRadar
          lang={lang}
          models={dataset.models}
          recentReleases={dataset.recentOpenRouterModels}
          benchmarks={dataset.benchmarks}
          onSelectModel={setSelectedModelId}
        />
      </main>

      <footer className="site-footer">
        <div>
          <strong>FrontierLens</strong> — UT LTAT.02.008 Data Visualization Project (2026) · Viljar Puusepp (961250). Data
          snapshot generated <span className="mono">{formatDateFull(dataset.generatedAt)}</span>.
          Live sync status: <strong>{syncState.message}</strong>.
        </div>
        <div className="footer-links">
          <a href={dataset.sourceUrls.epochPortal} target="_blank" rel="noopener noreferrer">
            Epoch AI (CC-BY-4.0)
          </a>
          <a href="https://openrouter.ai/models" target="_blank" rel="noopener noreferrer">
            OpenRouter API
          </a>
          <a href="https://models.dev" target="_blank" rel="noopener noreferrer">
            Models.dev
          </a>
          <a
            href={dataset.sourceUrls.ekiMoodupuu ?? 'https://xn--mdupuu-pxaa.eki.ee/'}
            target="_blank"
            rel="noopener noreferrer"
          >
            EKI Mõõdupuu (mõõdupuu.eki.ee)
          </a>
          <a href="./seletuskiri.html" target="_blank" rel="noopener noreferrer">
            Seletuskiri &amp; CVI (ET)
          </a>
        </div>
      </footer>
    </div>
  );
};

export default App;
