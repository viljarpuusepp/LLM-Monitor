import React, { useCallback, useEffect, useMemo, useState } from 'react';
import rawSnapshot from './data/models.json';
import type {
  LiveSyncState,
  ModelRecord,
  MonitorDataset,
  OpenRouterApiModel,
  RegionBloc,
  WeightType,
} from './types/llm';
import { pick, useLanguage } from './i18n/lang';
import {
  computeStoryMetrics,
  computeSuperpowerSummaries,
  getRegionBloc,
  mergeLiveOpenRouter,
} from './utils/analytics';
import { formatDateFull, formatPrice, scrollToSection } from './utils/format';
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

const PAGE_TITLES = {
  en: 'FrontierLens — LLM Capability & Cost Monitor',
  et: 'FrontierLens — LLM-ide võimekuse ja hinna vaatleja',
};

const VALID_BLOCS: Array<Exclude<RegionBloc, 'Unattributed'>> = [
  'USA',
  'China',
  'EU / Europe',
  'UAE & RoW',
  'India',
  'Russia',
];

function readInitialUrlState(): {
  y: 'eci' | 'eki';
  weights: 'all' | WeightType;
  bloc: 'all' | Exclude<RegionBloc, 'Unattributed'>;
  model: string | null;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const yParam = params.get('y');
    const wParam = params.get('weights');
    const bParam = params.get('bloc');
    const mParam = params.get('model');
    return {
      y: yParam === 'eki' ? 'eki' : 'eci',
      weights: wParam === 'open' || wParam === 'closed' ? wParam : 'all',
      bloc:
        bParam && VALID_BLOCS.includes(bParam as Exclude<RegionBloc, 'Unattributed'>)
          ? (bParam as Exclude<RegionBloc, 'Unattributed'>)
          : 'all',
      model: mParam ? mParam : null,
    };
  } catch {
    return { y: 'eci', weights: 'all', bloc: 'all', model: null };
  }
}

function computeFrontierForMetric(
  list: ModelRecord[],
  getY: (m: ModelRecord) => number | null
): ModelRecord[] {
  const sorted = [...list].sort((a, b) => {
    const pa = a.blendedPricePer1M ?? Infinity;
    const pb = b.blendedPricePer1M ?? Infinity;
    if (pa !== pb) return pa - pb;
    return (getY(b) ?? 0) - (getY(a) ?? 0);
  });
  const out: ModelRecord[] = [];
  let bestY = -Infinity;
  for (const m of sorted) {
    const y = getY(m);
    if (y === null) continue;
    if (y > bestY) {
      out.push(m);
      bestY = y;
    }
  }
  return out;
}

export const App: React.FC = () => {
  const [lang, setLang] = useLanguage('en', PAGE_TITLES);
  const [dataset, setDataset] = useState<MonitorDataset>(bundledDataset);
  const initialUrl = useMemo(() => readInitialUrlState(), []);
  const [yAxisMetric, setYAxisMetric] = useState<'eci' | 'eki'>(initialUrl.y);
  const [weightFilter, setWeightFilter] = useState<'all' | WeightType>(initialUrl.weights);
  const [blocFilter, setBlocFilter] = useState<'all' | Exclude<RegionBloc, 'Unattributed'>>(
    initialUrl.bloc
  );
  const [selectedModelId, setSelectedModelId] = useState<string | null>(initialUrl.model);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [syncState, setSyncState] = useState<LiveSyncState>({
    status: 'snapshot',
    lastSyncAt: bundledDataset.generatedAt,
    liveModelsSeen: bundledDataset.counts.openRouterCatalogTotal,
    pricesUpdated: 0,
    newModelsDiscovered: 0,
    message: '',
  });

  // Sync key view state to URL without breaking ?lang=
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (yAxisMetric === 'eki') url.searchParams.set('y', 'eki');
      else url.searchParams.delete('y');

      if (weightFilter !== 'all') url.searchParams.set('weights', weightFilter);
      else url.searchParams.delete('weights');

      if (blocFilter !== 'all') url.searchParams.set('bloc', blocFilter);
      else url.searchParams.delete('bloc');

      if (selectedModelId) url.searchParams.set('model', selectedModelId);
      else url.searchParams.delete('model');

      window.history.replaceState(null, '', url.toString());
    } catch {
      // Ignore history errors in restricted contexts
    }
  }, [yAxisMetric, weightFilter, blocFilter, selectedModelId]);

  // Global keyboard shortcuts (F15): '/' focuses Radar search, 'Escape' clears selected model
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase() ?? '';
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape' && tag !== 'SELECT') {
        setSelectedModelId(null);
      } else if (e.key === '/' && !isEditable && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const searchEl = document.getElementById('radar-search-input') as HTMLInputElement | null;
        scrollToSection('radar-section');
        if (searchEl) {
          window.setTimeout(() => searchEl.focus(), 180);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Floating back-to-top button visibility
  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 700);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const runLiveSync = useCallback(async () => {
    setSyncState((prev) => ({ ...prev, status: 'syncing' }));

    let base = dataset;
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
        message: '',
      });
    } catch {
      setDataset(base);
      setSyncState({
        status: 'offline',
        lastSyncAt: base.generatedAt,
        liveModelsSeen: base.counts.openRouterCatalogTotal,
        pricesUpdated: 0,
        newModelsDiscovered: 0,
        message: '',
      });
    }
  }, [dataset]);

  useEffect(() => {
    void runLiveSync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncMessage = useMemo(() => {
    const snapDate = formatDateFull(dataset.generatedAt, lang);
    if (syncState.status === 'syncing') {
      return pick(lang, 'Contacting OpenRouter public API…', 'Ühendun OpenRouteri avaliku API-ga…');
    }
    if (syncState.status === 'live') {
      return pick(
        lang,
        `Live OpenRouter sync OK · ${syncState.liveModelsSeen} models checked · ${syncState.pricesUpdated} prices updated · ${syncState.newModelsDiscovered} new listings`,
        `OpenRouteri live-sünk OK · ${syncState.liveModelsSeen} mudelit kontrollitud · ${syncState.pricesUpdated} hinda uuendatud · ${syncState.newModelsDiscovered} uut mudelit`
      );
    }
    if (syncState.status === 'offline') {
      return pick(
        lang,
        `Could not reach live API — showing verified offline snapshot (${snapDate})`,
        `Live API ei vastanud — kuvatakse kinnitatud offline varukoopia (${snapDate})`
      );
    }
    return pick(
      lang,
      `Loaded bundled snapshot generated on ${snapDate}`,
      `Laaditud kaasa pandud andmekoopia (${snapDate})`
    );
  }, [syncState, dataset.generatedAt, lang]);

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
    () => computeSuperpowerSummaries(dataset.models, lang),
    [dataset.models, lang]
  );

  const usaSharePct = superpowerSummary.blocs.find((b) => b.bloc === 'USA')?.sharePct ?? 0;
  const chinaSharePct = superpowerSummary.blocs.find((b) => b.bloc === 'China')?.sharePct ?? 0;
  const euSharePct = superpowerSummary.blocs.find((b) => b.bloc === 'EU / Europe')?.sharePct ?? 0;

  // Reactive Telemetry Board calculations responding to active filters (F6)
  const reactiveTelemetry = useMemo(() => {
    const getY = (m: ModelRecord): number | null => {
      if (yAxisMetric === 'eki') {
        const v = m.benchmarks.eki_et;
        return v === null || v === undefined ? null : v;
      }
      return m.eci;
    };

    const activePriced = dataset.models.filter((m) => {
      const p = m.blendedPricePer1M;
      if (p === null || p === undefined || p <= 0.005) return false;
      if (getY(m) === null) return false;
      if (weightFilter !== 'all' && m.weightType !== weightFilter) return false;
      if (blocFilter !== 'all' && getRegionBloc(m) !== blocFilter) return false;
      return true;
    });

    const activeFrontier = computeFrontierForMetric(activePriced, getY);
    const frontierDesc = [...activeFrontier].sort((a, b) => (getY(b) ?? 0) - (getY(a) ?? 0));

    // Guarantee both top closed and top open frontier models (e.g. Tencent Hy4) appear in Pareto Board
    let paretoBoardModels = frontierDesc.slice(0, 4);
    if (
      paretoBoardModels.length >= 4 &&
      !paretoBoardModels.some((m) => m.weightType === 'open')
    ) {
      const bestOpenFrontier = frontierDesc.find((m) => m.weightType === 'open');
      if (bestOpenFrontier) {
        paretoBoardModels = [...frontierDesc.slice(0, 3), bestOpenFrontier];
      }
    }

    const sortedAll = [...activePriced].sort((a, b) => (getY(b) ?? 0) - (getY(a) ?? 0));
    const activeLeader = sortedAll[0] ?? null;

    const openCandidates = activePriced
      .filter((m) => m.weightType === 'open')
      .sort((a, b) => (getY(b) ?? 0) - (getY(a) ?? 0));
    const valueOpenPool = openCandidates.filter((m) => (m.blendedPricePer1M ?? Infinity) <= 2);
    const activeOpenBest = valueOpenPool[0] ?? openCandidates[0] ?? null;

    const leaderScore = activeLeader ? getY(activeLeader) ?? 0 : 0;
    const openScore = activeOpenBest ? getY(activeOpenBest) ?? 0 : 0;
    const activeOpenSharePct =
      activeLeader && activeOpenBest && leaderScore > 0 ? (openScore / leaderScore) * 100 : 0;
    const activeCostMultiple =
      activeLeader &&
      activeOpenBest &&
      (activeOpenBest.blendedPricePer1M ?? 0) > 0 &&
      (activeLeader.blendedPricePer1M ?? 0) > 0
        ? (activeLeader.blendedPricePer1M ?? 0) / (activeOpenBest.blendedPricePer1M ?? 1)
        : 0;

    const activeBlocEntry =
      blocFilter !== 'all'
        ? superpowerSummary.blocs.find((b) => b.bloc === blocFilter) ?? null
        : null;

    return {
      activeLeader,
      activeOpenBest,
      activeOpenSharePct,
      activeCostMultiple,
      paretoBoardModels,
      activeBlocCount: activeBlocEntry?.count ?? null,
      activeBlocSharePct: activeBlocEntry?.sharePct ?? null,
    };
  }, [dataset.models, yAxisMetric, weightFilter, blocFilter, superpowerSummary.blocs]);

  const isBoardFiltered =
    yAxisMetric !== 'eci' || weightFilter !== 'all' || blocFilter !== 'all';

  const resetPrimaryFilters = useCallback(() => {
    setYAxisMetric('eci');
    setWeightFilter('all');
    setBlocFilter('all');
  }, []);

  const localizedHeadline =
    storyMetrics.frontierLeader && storyMetrics.topOpenValue && storyMetrics.costSavingsMultiplier >= 2
      ? pick(
          lang,
          `${storyMetrics.openShareOfFrontierPct.toFixed(0)}% of peak intelligence at ${storyMetrics.costSavingsMultiplier >= 10 ? `${Math.round(storyMetrics.costSavingsMultiplier)}×` : `${storyMetrics.costSavingsMultiplier.toFixed(1)}×`} lower cost`,
          `${storyMetrics.openShareOfFrontierPct.toFixed(0)}% tippvõimekusest ${storyMetrics.costSavingsMultiplier >= 10 ? `${Math.round(storyMetrics.costSavingsMultiplier)}×` : `${storyMetrics.costSavingsMultiplier.toFixed(1)}×`} odavamalt`
        )
      : pick(lang, storyMetrics.headline, 'Võimekus kasvab API tokenihinnaga logaritmiliselt');

  const localizedSubheadline =
    storyMetrics.frontierLeader && storyMetrics.topOpenValue
      ? pick(
          lang,
          `${storyMetrics.topOpenValue.name} (${formatPrice(storyMetrics.topOpenValue.blendedPricePer1M)}/1M) vs ${storyMetrics.frontierLeader.name} (${formatPrice(storyMetrics.frontierLeader.blendedPricePer1M)}/1M) · ${dataset.counts.pricedBenchmarked} priced models`,
          `${storyMetrics.topOpenValue.name} (${formatPrice(storyMetrics.topOpenValue.blendedPricePer1M)}/1M) vs ${storyMetrics.frontierLeader.name} (${formatPrice(storyMetrics.frontierLeader.blendedPricePer1M)}/1M) · ${dataset.counts.pricedBenchmarked} hinnastatud mudelit`
        )
      : pick(
          lang,
          storyMetrics.subheadline,
          'Võrdle Epoch AI ECI skoori 3:1 segahinnaga (USD / 1M tokenit).'
        );

  const sideBoard = (
    <KpiStrip
      lang={lang}
      metrics={storyMetrics}
      counts={dataset.counts}
      latestReleaseDate={dataset.latestReleaseDate}
      usaSharePct={usaSharePct}
      chinaSharePct={chinaSharePct}
      euSharePct={euSharePct}
      indiaCount={superpowerSummary.indiaCount}
      russiaCount={superpowerSummary.russiaCount}
      yAxisMetric={yAxisMetric}
      weightFilter={weightFilter}
      blocFilter={blocFilter}
      isFiltered={isBoardFiltered}
      activeLeader={reactiveTelemetry.activeLeader}
      activeOpenBest={reactiveTelemetry.activeOpenBest}
      activeOpenSharePct={reactiveTelemetry.activeOpenSharePct}
      activeCostMultiple={reactiveTelemetry.activeCostMultiple}
      activeBlocCount={reactiveTelemetry.activeBlocCount}
      activeBlocSharePct={reactiveTelemetry.activeBlocSharePct}
      paretoTop={reactiveTelemetry.paretoBoardModels}
      selectedModelId={selectedModelId}
      onSelectModel={(id) => setSelectedModelId((prev) => (prev === id ? null : id))}
      onResetFilters={resetPrimaryFilters}
    />
  );

  return (
    <div className="app-shell">
      <Header
        lang={lang}
        onLangChange={setLang}
        generatedAt={dataset.generatedAt}
        syncState={syncState}
        syncMessage={syncMessage}
        onSync={() => void runLiveSync()}
      />

      <main id="main-content">
        <ParetoChart
          lang={lang}
          models={dataset.models}
          latestReleaseDate={dataset.latestReleaseDate}
          selectedModelId={selectedModelId}
          onSelectModel={(id) => setSelectedModelId((prev) => (prev === id ? null : id))}
          yAxisMetric={yAxisMetric}
          onYAxisMetricChange={setYAxisMetric}
          weightFilter={weightFilter}
          onWeightFilterChange={setWeightFilter}
          blocFilter={blocFilter}
          onBlocFilterChange={setBlocFilter}
          storyHeadline={localizedHeadline}
          storySubheadline={localizedSubheadline}
          sideBoard={sideBoard}
        />

        <ExecutiveSummary
          lang={lang}
          metrics={storyMetrics}
          counts={dataset.counts}
          usChinaSharePct={superpowerSummary.usChinaSharePct}
          usaSharePct={usaSharePct}
          chinaSharePct={chinaSharePct}
          euSharePct={euSharePct}
          indiaCount={superpowerSummary.indiaCount}
          russiaCount={superpowerSummary.russiaCount}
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

        <NewModelsRadar
          lang={lang}
          models={dataset.models}
          recentReleases={dataset.recentOpenRouterModels}
          benchmarks={dataset.benchmarks}
          onSelectModel={setSelectedModelId}
        />

        <PipelineDiagram lang={lang} />
      </main>

      {showBackToTop && (
        <button
          type="button"
          className="back-to-top-btn"
          aria-label={pick(lang, 'Jump back to 01 Pareto chart', 'Tagasi 01 Pareto graafiku juurde')}
          onClick={() => scrollToSection('pareto-section')}
        >
          {pick(lang, '↑ 01 Pareto', '↑ 01 Pareto')}
        </button>
      )}

      <footer className="site-footer">
        <div>
          <strong>FrontierLens</strong> —{' '}
          {pick(
            lang,
            'UT LTAT.02.008 Data Visualization Project (2026) · Viljar Puusepp (961250). Snapshot:',
            'TÜ LTAT.02.008 Andmete visualiseerimise projekt (2026) · Viljar Puusepp (961250). Seis:'
          )}{' '}
          <span className="mono">{formatDateFull(dataset.generatedAt, lang)}</span> ·{' '}
          {syncMessage}
        </div>
        <div className="footer-links">
          <a href={`./advisor.html?lang=${lang}`}>
            {pick(lang, 'Plan Advisor →', 'Paketijuhend →')}
          </a>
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
            EKI Mõõdupuu
          </a>
          <a href="./seletuskiri.html" target="_blank" rel="noopener noreferrer">
            {pick(lang, 'Report & CVI (ET)', 'Seletuskiri & CVI')}
          </a>
        </div>
      </footer>
    </div>
  );
};

export default App;
