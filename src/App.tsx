import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import rawSnapshot from './data/models.json';
import type {
  EraFilter,
  HighlightMode,
  LiveSyncState,
  MatrixCohort,
  ModelRecord,
  MonitorDataset,
  OpenRouterApiModel,
  PriceMetric,
  RegionBloc,
  WeightType,
} from './types/llm';
import { pick, useLanguage } from './i18n/lang';
import {
  computeStoryMetrics,
  computeSuperpowerSummaries,
  countUnbenchmarkedRecent,
  getModelPrice,
  getRegionBloc,
  mergeLiveOpenRouter,
  selectTopOpenValueModel,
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
  era: EraFilter;
  price: PriceMetric;
  lab: string;
  density: 'all' | 'top60' | 'pareto';
  model: string | null;
  color: HighlightMode;
  labels: boolean;
  ctx: boolean;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const yParam = params.get('y');
    const wParam = params.get('weights');
    const bParam = params.get('bloc');
    const eParam = params.get('era');
    const pParam = params.get('price');
    const lParam = params.get('lab');
    const dParam = params.get('density');
    const mParam = params.get('model');
    const cParam = params.get('color');
    const lblParam = params.get('labels');
    const ctxParam = params.get('ctx');
    const validModel =
      mParam && bundledDataset.models.some((m) => m.id === mParam) ? mParam : null;
    return {
      y: yParam === 'eki' ? 'eki' : 'eci',
      weights: wParam === 'open' || wParam === 'closed' ? wParam : 'all',
      bloc:
        bParam && VALID_BLOCS.includes(bParam as Exclude<RegionBloc, 'Unattributed'>)
          ? (bParam as Exclude<RegionBloc, 'Unattributed'>)
          : 'all',
      era: eParam === '2026' || eParam === '6m' ? eParam : 'all',
      price: pParam === 'input' || pParam === 'output' ? pParam : 'blended',
      lab: lParam ? lParam : 'all',
      density: dParam === 'all' || dParam === 'pareto' ? dParam : 'top60',
      model: validModel,
      color: cParam === 'bloc' || cParam === 'weight' || cParam === 'lab' ? cParam : 'pareto',
      labels: lblParam !== '0',
      ctx: ctxParam === '1',
    };
  } catch {
    return {
      y: 'eci',
      weights: 'all',
      bloc: 'all',
      era: 'all',
      price: 'blended',
      lab: 'all',
      density: 'top60',
      model: null,
      color: 'pareto',
      labels: true,
      ctx: false,
    };
  }
}

function computeFrontierForMetric(
  list: ModelRecord[],
  getY: (m: ModelRecord) => number | null,
  priceMetric: PriceMetric
): ModelRecord[] {
  const sorted = [...list].sort((a, b) => {
    const pa = getModelPrice(a, priceMetric) ?? Infinity;
    const pb = getModelPrice(b, priceMetric) ?? Infinity;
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

function blocTagLabel(bloc: Exclude<RegionBloc, 'Unattributed'>, lang: 'en' | 'et'): string {
  if (lang === 'en') {
    return bloc === 'EU / Europe' ? 'EU' : bloc;
  }
  switch (bloc) {
    case 'China':
      return 'Hiina';
    case 'EU / Europe':
      return 'EL';
    case 'UAE & RoW':
      return 'AÜE/muu';
    case 'Russia':
      return 'Venemaa';
    default:
      return bloc;
  }
}

export const App: React.FC = () => {
  const [lang, setLang] = useLanguage('en', PAGE_TITLES);
  const baseSnapshotRef = useRef<MonitorDataset>(bundledDataset);
  const [dataset, setDataset] = useState<MonitorDataset>(bundledDataset);
  const initialUrl = useMemo(() => readInitialUrlState(), []);

  // Single-source-of-truth filter & display state shared by headline, Pareto chart, and telemetry rail
  const [yAxisMetric, setYAxisMetric] = useState<'eci' | 'eki'>(initialUrl.y);
  const [weightFilter, setWeightFilter] = useState<'all' | WeightType>(initialUrl.weights);
  const [blocFilter, setBlocFilter] = useState<'all' | Exclude<RegionBloc, 'Unattributed'>>(
    initialUrl.bloc
  );
  const [eraFilter, setEraFilter] = useState<EraFilter>(initialUrl.era);
  const [priceMetric, setPriceMetric] = useState<PriceMetric>(initialUrl.price);
  const [labFilter, setLabFilter] = useState<string>(initialUrl.lab);
  const [density, setDensity] = useState<'all' | 'top60' | 'pareto'>(initialUrl.density);
  const [highlightMode, setHighlightMode] = useState<HighlightMode>(initialUrl.color);
  const [showLabels, setShowLabels] = useState<boolean>(initialUrl.labels);
  const [scaleByContext, setScaleByContext] = useState<boolean>(initialUrl.ctx);
  const [resetNonce, setResetNonce] = useState(0);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(initialUrl.model);
  const [matrixCohortSync, setMatrixCohortSync] = useState<{
    cohort: MatrixCohort;
    nonce: number;
  } | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [syncState, setSyncState] = useState<LiveSyncState>({
    status: 'snapshot',
    lastSyncAt: bundledDataset.generatedAt,
    liveModelsSeen: bundledDataset.counts.openRouterCatalogTotal,
    pricesUpdated: 0,
    newModelsDiscovered: 0,
    message: '',
  });

  // Sync analytical view state to URL without disturbing ?lang=
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const setOrDelete = (k: string, v: string | null, def: string | null) => {
        if (v && v !== def) url.searchParams.set(k, v);
        else url.searchParams.delete(k);
      };
      setOrDelete('y', yAxisMetric, 'eci');
      setOrDelete('weights', weightFilter, 'all');
      setOrDelete('bloc', blocFilter, 'all');
      setOrDelete('era', eraFilter, 'all');
      setOrDelete('price', priceMetric, 'blended');
      setOrDelete('lab', labFilter, 'all');
      setOrDelete('density', density, 'top60');
      setOrDelete('model', selectedModelId, null);
      setOrDelete('color', highlightMode, 'pareto');
      setOrDelete('labels', showLabels ? '1' : '0', '1');
      setOrDelete('ctx', scaleByContext ? '1' : '0', '0');
      window.history.replaceState(null, '', url.toString());
    } catch {
      // Ignore history errors in restricted contexts
    }
  }, [
    yAxisMetric,
    weightFilter,
    blocFilter,
    eraFilter,
    priceMetric,
    labFilter,
    density,
    selectedModelId,
    highlightMode,
    showLabels,
    scaleByContext,
  ]);

  // Global keyboard shortcuts (F8): '/' focuses Radar search, 'Escape' clears selected model only outside inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase() ?? '';
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape' && !isEditable) {
        // Don't clear selection if sync dialog popover handles Escape first
        if (e.defaultPrevented) return;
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

    let base = baseSnapshotRef.current;
    if (window.location.protocol.startsWith('http')) {
      try {
        const snapResp = await fetch('./data/models.json', { cache: 'no-store' });
        if (snapResp.ok) {
          const freshSnap = (await snapResp.json()) as MonitorDataset;
          if (Array.isArray(freshSnap.models) && freshSnap.models.length > 0) {
            baseSnapshotRef.current = freshSnap;
            base = freshSnap;
          }
        }
      } catch {
        // Fallback silently to immutable bundled snapshot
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
  }, []);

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

  const pendingCount = useMemo(
    () => countUnbenchmarkedRecent(dataset.recentOpenRouterModels, dataset.models),
    [dataset.recentOpenRouterModels, dataset.models]
  );

  // Active filtered superpower shares for right-rail Stat 3 (F2: never fall back to global shares on empty views!)
  const reactiveTelemetry = useMemo(() => {
    const getY = (m: ModelRecord): number | null => {
      if (yAxisMetric === 'eki') {
        const v = m.benchmarks.eki_et;
        return v === null || v === undefined ? null : v;
      }
      return m.eci;
    };

    const refMs = dataset.latestReleaseDate
      ? new Date(`${dataset.latestReleaseDate}T00:00:00Z`).getTime()
      : Date.now();
    const sixMonthsMs = refMs - 183 * 24 * 60 * 60 * 1000;

    const matchesNonWeightNonBloc = (m: ModelRecord): boolean => {
      const p = getModelPrice(m, priceMetric);
      if (p === null || p <= 0.005) return false;
      if (getY(m) === null) return false;
      if (labFilter !== 'all' && m.organization !== labFilter) return false;
      if (eraFilter === '2026') {
        if (!m.releaseDate || !m.releaseDate.startsWith('2026')) return false;
      } else if (eraFilter === '6m') {
        if (!m.releaseDate) return false;
        const t = new Date(`${m.releaseDate}T00:00:00Z`).getTime();
        if (t < sixMonthsMs) return false;
      }
      return true;
    };

    // Pool matching ALL filters except weightFilter (so Weights: Open compares vs. overall/closed peak)
    const weightUnfilteredPool = dataset.models.filter(
      (m) =>
        matchesNonWeightNonBloc(m) &&
        (blocFilter === 'all' || getRegionBloc(m) === blocFilter)
    );

    // Pool matching ALL filters except blocFilter (for honest Region share denominator)
    const blocUnfilteredPool = dataset.models.filter(
      (m) =>
        matchesNonWeightNonBloc(m) &&
        (weightFilter === 'all' || m.weightType === weightFilter)
    );

    const activePriced =
      weightFilter === 'all'
        ? weightUnfilteredPool
        : weightUnfilteredPool.filter((m) => m.weightType === weightFilter);

    const activeFrontier = computeFrontierForMetric(activePriced, getY, priceMetric);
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

    const sortedActive = [...activePriced].sort((a, b) => (getY(b) ?? 0) - (getY(a) ?? 0));
    const activeLeader = sortedActive[0] ?? null;

    const overallSorted = [...weightUnfilteredPool].sort(
      (a, b) => (getY(b) ?? 0) - (getY(a) ?? 0)
    );
    const closedOverall =
      overallSorted.find((m) => m.weightType === 'closed') ?? overallSorted[0] ?? null;

    // Fallback global closed peak prevents 100.0% self-division in open-led regions like China/EU (F5)
    const globalClosedPool = dataset.models
      .filter((m) => {
        if (m.weightType !== 'closed') return false;
        const p = getModelPrice(m, priceMetric);
        if (p === null || p <= 0.005) return false;
        if (getY(m) === null) return false;
        if (labFilter !== 'all' && m.organization !== labFilter) return false;
        if (eraFilter === '2026') {
          if (!m.releaseDate || !m.releaseDate.startsWith('2026')) return false;
        } else if (eraFilter === '6m') {
          if (!m.releaseDate) return false;
          const t = new Date(`${m.releaseDate}T00:00:00Z`).getTime();
          if (t < sixMonthsMs) return false;
        }
        return true;
      })
      .sort((a, b) => (getY(b) ?? 0) - (getY(a) ?? 0));
    const globalClosedPeak = globalClosedPool[0] ?? null;

    const activeOpenBest = selectTopOpenValueModel(
      activeFrontier,
      activePriced,
      getY,
      priceMetric,
      1.5
    );

    const needClosedRef = weightFilter === 'open' || activeLeader?.weightType === 'open';
    const closedRef =
      closedOverall?.weightType === 'closed' ? closedOverall : globalClosedPeak;
    const efficiencyLeader = needClosedRef && closedRef ? closedRef : activeLeader;
    const efficiencyCompareNote =
      needClosedRef &&
      efficiencyLeader &&
      activeOpenBest &&
      efficiencyLeader.id !== activeOpenBest.id
        ? pick(lang, 'vs. closed peak', 'vs suletud tipp')
        : null;

    const refScore = efficiencyLeader ? getY(efficiencyLeader) ?? 0 : 0;
    const openScore = activeOpenBest ? getY(activeOpenBest) ?? 0 : 0;
    const refPrice = efficiencyLeader ? getModelPrice(efficiencyLeader, priceMetric) ?? 0 : 0;
    const openPrice = activeOpenBest ? getModelPrice(activeOpenBest, priceMetric) ?? 0 : 0;

    const activeOpenSharePct =
      efficiencyLeader && activeOpenBest && refScore > 0 ? (openScore / refScore) * 100 : 0;
    const activeCostMultiple =
      efficiencyLeader && activeOpenBest && openPrice > 0 && refPrice > 0
        ? refPrice / openPrice
        : 0;

    const attributedActive = activePriced.filter((m) => getRegionBloc(m) !== 'Unattributed');
    const attTotal = attributedActive.length;
    const activeUsaSharePct =
      attTotal > 0
        ? (attributedActive.filter((m) => getRegionBloc(m) === 'USA').length / attTotal) * 100
        : null;
    const activeChinaSharePct =
      attTotal > 0
        ? (attributedActive.filter((m) => getRegionBloc(m) === 'China').length / attTotal) * 100
        : null;
    const activeEuSharePct =
      attTotal > 0
        ? (attributedActive.filter((m) => getRegionBloc(m) === 'EU / Europe').length / attTotal) * 100
        : null;

    const blocPoolAtt = blocUnfilteredPool.filter((m) => getRegionBloc(m) !== 'Unattributed');
    const activeBlocTotalInView = blocPoolAtt.length;
    const activeBlocCount = blocFilter !== 'all' ? attTotal : null;
    const activeBlocSharePct =
      blocFilter !== 'all' && activeBlocTotalInView > 0
        ? (attTotal / activeBlocTotalInView) * 100
        : null;

    return {
      activeLeader,
      activeOpenBest,
      activeOpenSharePct,
      activeCostMultiple,
      efficiencyCompareNote,
      paretoBoardModels,
      activeParetoCount: activeFrontier.length,
      activeAttributedCount: attTotal,
      activeUsaSharePct,
      activeChinaSharePct,
      activeEuSharePct,
      activeBlocCount,
      activeBlocTotalInView,
      activeBlocSharePct,
    };
  }, [
    dataset.models,
    dataset.latestReleaseDate,
    yAxisMetric,
    weightFilter,
    blocFilter,
    eraFilter,
    priceMetric,
    labFilter,
    lang,
  ]);

  const filterScopeTags = useMemo(() => {
    const tags: string[] = [];
    if (yAxisMetric === 'eki') tags.push('EKI');
    if (weightFilter !== 'all') {
      tags.push(weightFilter === 'open' ? pick(lang, 'Open', 'Avatud') : pick(lang, 'Closed', 'Suletud'));
    }
    if (blocFilter !== 'all') tags.push(blocTagLabel(blocFilter, lang));
    if (eraFilter !== 'all') tags.push(eraFilter === '2026' ? '2026' : pick(lang, '6 mo', '6 kuud'));
    if (priceMetric !== 'blended') {
      tags.push(priceMetric === 'input' ? pick(lang, 'Input $', 'Sisend $') : pick(lang, 'Output $', 'Väljund $'));
    }
    if (labFilter !== 'all') tags.push(labFilter);
    return tags;
  }, [yAxisMetric, weightFilter, blocFilter, eraFilter, priceMetric, labFilter, lang]);

  const isBoardFiltered = filterScopeTags.length > 0;

  const resetAllFilters = useCallback(() => {
    setYAxisMetric('eci');
    setWeightFilter('all');
    setBlocFilter('all');
    setEraFilter('all');
    setPriceMetric('blended');
    setLabFilter('all');
    setDensity('top60');
    setHighlightMode('pareto');
    setShowLabels(true);
    setScaleByContext(false);
    setResetNonce((n) => n + 1);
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

  const handleOpenMatrix = useCallback(() => {
    if (weightFilter === 'open') {
      setMatrixCohortSync({ cohort: 'open', nonce: Date.now() });
    } else if (weightFilter === 'closed') {
      setMatrixCohortSync({ cohort: 'closed', nonce: Date.now() });
    } else if (blocFilter !== 'all') {
      setMatrixCohortSync({ cohort: 'superpowers', nonce: Date.now() });
    }
    scrollToSection('matrix-section');
  }, [weightFilter, blocFilter]);

  const sideBoard = (
    <KpiStrip
      lang={lang}
      metrics={storyMetrics}
      latestReleaseDate={dataset.latestReleaseDate}
      usaSharePct={usaSharePct}
      chinaSharePct={chinaSharePct}
      euSharePct={euSharePct}
      indiaCount={superpowerSummary.indiaCount}
      russiaCount={superpowerSummary.russiaCount}
      yAxisMetric={yAxisMetric}
      weightFilter={weightFilter}
      blocFilter={blocFilter}
      priceMetric={priceMetric}
      isFiltered={isBoardFiltered}
      filterScopeTags={filterScopeTags}
      efficiencyCompareNote={reactiveTelemetry.efficiencyCompareNote}
      activeLeader={reactiveTelemetry.activeLeader}
      activeOpenBest={reactiveTelemetry.activeOpenBest}
      activeOpenSharePct={reactiveTelemetry.activeOpenSharePct}
      activeCostMultiple={reactiveTelemetry.activeCostMultiple}
      activeBlocCount={reactiveTelemetry.activeBlocCount}
      activeBlocTotalInView={reactiveTelemetry.activeBlocTotalInView}
      activeBlocSharePct={reactiveTelemetry.activeBlocSharePct}
      activeParetoCount={reactiveTelemetry.activeParetoCount}
      activeAttributedCount={reactiveTelemetry.activeAttributedCount}
      activeUsaSharePct={reactiveTelemetry.activeUsaSharePct}
      activeChinaSharePct={reactiveTelemetry.activeChinaSharePct}
      activeEuSharePct={reactiveTelemetry.activeEuSharePct}
      pendingCount={pendingCount}
      paretoTop={reactiveTelemetry.paretoBoardModels}
      selectedModelId={selectedModelId}
      onSelectModel={(id) => setSelectedModelId((prev) => (prev === id ? null : id))}
      onResetFilters={resetAllFilters}
      onOpenMatrix={handleOpenMatrix}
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
          eraFilter={eraFilter}
          onEraFilterChange={setEraFilter}
          priceMetric={priceMetric}
          onPriceMetricChange={setPriceMetric}
          labFilter={labFilter}
          onLabFilterChange={setLabFilter}
          density={density}
          onDensityChange={setDensity}
          highlightMode={highlightMode}
          onHighlightModeChange={setHighlightMode}
          showLabels={showLabels}
          onShowLabelsChange={setShowLabels}
          scaleByContext={scaleByContext}
          onScaleByContextChange={setScaleByContext}
          resetNonce={resetNonce}
          onResetAllFilters={resetAllFilters}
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
          cohortSync={matrixCohortSync}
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

      <footer className="site-footer has-back-to-top">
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
