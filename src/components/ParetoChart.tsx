import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  EraFilter,
  HighlightMode,
  ModelRecord,
  PriceMetric,
  RegionBloc,
  WeightType,
} from '../types/llm';
import {
  BLOC_COLORS,
  getModelPrice,
  getRegionBloc,
  isJointCountry,
  resolveLabelCollisions,
  selectTopOpenValueModel,
  type LabelCandidate,
} from '../utils/analytics';
import { type Lang, pick } from '../i18n/lang';
import {
  formatContext,
  formatDateShort,
  formatPrice,
  formatPriceShort,
  formatPriceSource,
  scrollToSection,
} from '../utils/format';

interface ParetoChartProps {
  lang: Lang;
  models: ModelRecord[];
  latestReleaseDate: string | null;
  selectedModelId: string | null;
  onSelectModel: (id: string | null) => void;
  yAxisMetric: 'eci' | 'eki';
  onYAxisMetricChange: (metric: 'eci' | 'eki') => void;
  weightFilter: 'all' | WeightType;
  onWeightFilterChange: (w: 'all' | WeightType) => void;
  blocFilter: 'all' | Exclude<RegionBloc, 'Unattributed'>;
  onBlocFilterChange: (bloc: 'all' | Exclude<RegionBloc, 'Unattributed'>) => void;
  eraFilter: EraFilter;
  onEraFilterChange: (era: EraFilter) => void;
  priceMetric: PriceMetric;
  onPriceMetricChange: (p: PriceMetric) => void;
  labFilter: string;
  onLabFilterChange: (lab: string) => void;
  density: 'all' | 'top60' | 'pareto';
  onDensityChange: (d: 'all' | 'top60' | 'pareto') => void;
  highlightMode: HighlightMode;
  onHighlightModeChange: (m: HighlightMode) => void;
  showLabels: boolean;
  onShowLabelsChange: (v: boolean) => void;
  scaleByContext: boolean;
  onScaleByContextChange: (v: boolean) => void;
  resetNonce: number;
  onResetAllFilters: () => void;
  storyHeadline: string;
  storySubheadline: string;
  sideBoard?: React.ReactNode;
}

// High-separation colorblind-safe Terminal Signage lab palette (includes hero open lab Tencent, F12)
const TOP_LAB_PALETTE: Array<{ match: string; label: string; color: string }> = [
  { match: 'openai', label: 'OpenAI', color: '#0057b8' },
  { match: 'google', label: 'Google DeepMind', color: '#007a6c' },
  { match: 'anthropic', label: 'Anthropic', color: '#b88a00' },
  { match: 'deepseek', label: 'DeepSeek', color: '#d9381e' },
  { match: 'tencent', label: 'Tencent', color: '#6a3d9a' },
];

function getBlocColor(m: ModelRecord): string {
  const b = getRegionBloc(m);
  if (b === 'Unattributed') return '#8f969e';
  return BLOC_COLORS[b] ?? '#555c65';
}

function getLabColor(org: string): string {
  const lower = org.toLowerCase();
  const hit = TOP_LAB_PALETTE.find((entry) => lower.includes(entry.match));
  return hit ? hit.color : '#555c65';
}

function localizeBloc(bloc: RegionBloc, lang: Lang): string {
  if (lang === 'en') return bloc;
  switch (bloc) {
    case 'China':
      return 'Hiina';
    case 'EU / Europe':
      return 'EL / Euroopa';
    case 'UAE & RoW':
      return 'AÜE ja muu';
    case 'India':
      return 'India';
    case 'Russia':
      return 'Venemaa';
    case 'Unattributed':
      return 'Määramata';
    default:
      return bloc;
  }
}

function diamondPath(cx: number, cy: number, r: number): string {
  return `M ${cx} ${cy - r} L ${cx + r} ${cy} L ${cx} ${cy + r} L ${cx - r} ${cy} Z`;
}

export const ParetoChart: React.FC<ParetoChartProps> = ({
  lang,
  models,
  latestReleaseDate,
  selectedModelId,
  onSelectModel,
  yAxisMetric,
  onYAxisMetricChange,
  weightFilter,
  onWeightFilterChange,
  blocFilter,
  onBlocFilterChange,
  eraFilter,
  onEraFilterChange,
  priceMetric,
  onPriceMetricChange,
  labFilter,
  onLabFilterChange,
  density,
  onDensityChange,
  highlightMode,
  onHighlightModeChange,
  showLabels,
  onShowLabelsChange,
  scaleByContext,
  onScaleByContextChange,
  resetNonce,
  onResetAllFilters,
  storyHeadline,
  storySubheadline,
  sideBoard,
}) => {
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [focusedPointId, setFocusedPointId] = useState<string | null>(null);
  const [isSvgFocusActive, setIsSvgFocusActive] = useState(false);
  const pointRefs = useRef<Map<string, SVGElement>>(new Map());
  const [hovered, setHovered] = useState<{ model: ModelRecord; x: number; y: number } | null>(
    null
  );
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(max-width: 640px)').matches)
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 640px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Reset local popover state is handled cleanly by parent App.tsx (F13)
  void resetNonce;

  const isCoarsePointer =
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)').matches);

  const getYVal = (m: ModelRecord): number | null => {
    if (yAxisMetric === 'eki') {
      const v = m.benchmarks.eki_et;
      return v === null || v === undefined ? null : v;
    }
    return m.eci;
  };

  const secondaryActiveCount =
    (eraFilter !== 'all' ? 1 : 0) +
    (priceMetric !== 'blended' ? 1 : 0) +
    (highlightMode !== 'pareto' ? 1 : 0) +
    (density !== 'top60' ? 1 : 0) +
    (labFilter !== 'all' ? 1 : 0) +
    (!showLabels ? 1 : 0) +
    (scaleByContext ? 1 : 0);

  const anyFilterActive =
    weightFilter !== 'all' ||
    blocFilter !== 'all' ||
    yAxisMetric !== 'eci' ||
    secondaryActiveCount > 0;

  const resetAllFilters = () => {
    onResetAllFilters();
  };

  // Filter labs by active Y-axis metric so EKI mode never offers 0-EKI labs (F13)
  const topLabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of models) {
      if (getModelPrice(m, priceMetric) === null) continue;
      if (getYVal(m) === null) continue;
      counts.set(m.organization, (counts.get(m.organization) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([name]) => name);
  }, [models, priceMetric, yAxisMetric]);

  useEffect(() => {
    if (labFilter !== 'all' && !topLabs.includes(labFilter)) {
      onLabFilterChange('all');
    }
  }, [topLabs, labFilter, onLabFilterChange]);

  const { totalPricedForMetric, unpricedCountForMetric } = useMemo(() => {
    let priced = 0;
    let unpriced = 0;
    for (const m of models) {
      if (getYVal(m) === null) continue;
      const p = getModelPrice(m, priceMetric);
      if (p !== null && p > 0.005) priced += 1;
      else unpriced += 1;
    }
    return { totalPricedForMetric: priced, unpricedCountForMetric: unpriced };
  }, [models, priceMetric, yAxisMetric]);

  // F5: Always compute Pareto frontier across ALL matching priced models BEFORE Top 60 visual density
  const fullFilteredModels = useMemo(() => {
    const refMs = latestReleaseDate
      ? new Date(`${latestReleaseDate}T00:00:00Z`).getTime()
      : Date.now();
    const sixMonthsMs = refMs - 183 * 24 * 60 * 60 * 1000;

    return models.filter((m) => {
      const p = getModelPrice(m, priceMetric);
      if (p === null || p <= 0.005) return false;
      if (getYVal(m) === null) return false;
      if (weightFilter !== 'all' && m.weightType !== weightFilter) return false;
      if (blocFilter !== 'all' && getRegionBloc(m) !== blocFilter) return false;
      if (labFilter !== 'all' && m.organization !== labFilter) return false;
      if (eraFilter === '2026') {
        if (!m.releaseDate || !m.releaseDate.startsWith('2026')) return false;
      } else if (eraFilter === '6m') {
        if (!m.releaseDate) return false;
        const t = new Date(`${m.releaseDate}T00:00:00Z`).getTime();
        if (t < sixMonthsMs) return false;
      }
      return true;
    });
  }, [models, priceMetric, weightFilter, blocFilter, labFilter, eraFilter, latestReleaseDate, yAxisMetric]);

  const frontier = useMemo(() => {
    const priced = [...fullFilteredModels].sort((a, b) => {
      const pa = getModelPrice(a, priceMetric) ?? Infinity;
      const pb = getModelPrice(b, priceMetric) ?? Infinity;
      if (pa !== pb) return pa - pb;
      return (getYVal(b) ?? 0) - (getYVal(a) ?? 0);
    });
    const out: ModelRecord[] = [];
    let bestY = -Infinity;
    for (const m of priced) {
      const y = getYVal(m) ?? -Infinity;
      if (y > bestY) {
        out.push(m);
        bestY = y;
      }
    }
    return out;
  }, [fullFilteredModels, priceMetric, yAxisMetric]);

  const frontierIds = useMemo(() => new Set(frontier.map((m) => m.id)), [frontier]);

  const filteredModels = useMemo(() => {
    let base: ModelRecord[];
    if (density === 'pareto') {
      base = [...frontier];
    } else if (density === 'all') {
      base = [...fullFilteredModels];
    } else {
      // top60 mode: top 60 by Y-score UNION all Pareto-optimal models so the frontier is never truncated
      base = [...fullFilteredModels]
        .sort((a, b) => (getYVal(b) ?? 0) - (getYVal(a) ?? 0))
        .slice(0, 60);
      const seen = new Set(base.map((m) => m.id));
      for (const f of frontier) {
        if (!seen.has(f.id)) {
          base.push(f);
          seen.add(f.id);
        }
      }
    }
    // Always keep an explicitly selected model plotted whenever it matches active analytical filters (F1)
    if (selectedModelId && !base.some((m) => m.id === selectedModelId)) {
      const selInFull = fullFilteredModels.find((m) => m.id === selectedModelId);
      if (selInFull) base.push(selInFull);
    }
    return base;
  }, [density, frontier, fullFilteredModels, selectedModelId, yAxisMetric]);

  // Ordered points for roving tabindex keyboard traversal (F2)
  const orderedPoints = useMemo(() => {
    const fPts = filteredModels
      .filter((m) => frontierIds.has(m.id))
      .sort((a, b) => (getYVal(b) ?? 0) - (getYVal(a) ?? 0));
    const dPts = filteredModels
      .filter((m) => !frontierIds.has(m.id))
      .sort((a, b) => (getYVal(b) ?? 0) - (getYVal(a) ?? 0));
    return [...fPts, ...dPts];
  }, [filteredModels, frontierIds, yAxisMetric]);

  const activeTabPointId = useMemo(() => {
    if (focusedPointId && orderedPoints.some((m) => m.id === focusedPointId)) {
      return focusedPointId;
    }
    if (selectedModelId && orderedPoints.some((m) => m.id === selectedModelId)) {
      return selectedModelId;
    }
    return orderedPoints[0]?.id ?? null;
  }, [focusedPointId, selectedModelId, orderedPoints]);

  // F1: Dynamic headline & subheadline for BOTH Global ECI and EKI whenever any analytical filter is active
  const analyticalFilterActive =
    weightFilter !== 'all' ||
    blocFilter !== 'all' ||
    eraFilter !== 'all' ||
    priceMetric !== 'blended' ||
    labFilter !== 'all';

  const activeScopeParts: string[] = [];
  if (weightFilter !== 'all') {
    activeScopeParts.push(
      weightFilter === 'open' ? pick(lang, 'open-weight', 'avatud kaaludega') : pick(lang, 'closed-weight', 'suletud kaaludega')
    );
  }
  if (blocFilter !== 'all') activeScopeParts.push(localizeBloc(blocFilter, lang));
  if (labFilter !== 'all') activeScopeParts.push(labFilter);
  if (eraFilter !== 'all') activeScopeParts.push(eraFilter === '2026' ? '2026' : pick(lang, 'last 6 mo', 'viim. 6 kuud'));
  const activeScopeLabel = activeScopeParts.join(' · ') || pick(lang, 'selected view', 'valitud vaade');

  const { activeHeadline, activeSubheadline } = useMemo(() => {
    if (yAxisMetric === 'eci' && !analyticalFilterActive) {
      return { activeHeadline: storyHeadline, activeSubheadline: storySubheadline };
    }
    const sorted = [...frontier].sort((a, b) => (getYVal(b) ?? 0) - (getYVal(a) ?? 0));
    const top = sorted[0];
    const openBest = selectTopOpenValueModel(frontier, fullFilteredModels, getYVal, priceMetric, 1.5);

    const metricShort = yAxisMetric === 'eki' ? 'EKI' : 'ECI';
    const formatScore = (m: ModelRecord) =>
      yAxisMetric === 'eki' ? `${(getYVal(m) ?? 0).toFixed(1)}%` : (getYVal(m) ?? 0).toFixed(1);

    if (!top) {
      return {
        activeHeadline: pick(
          lang,
          `No ${metricShort} models match ${activeScopeLabel}`,
          `Filtritele (${activeScopeLabel}) vastavaid ${metricShort} mudeleid pole`
        ),
        activeSubheadline: pick(
          lang,
          'Adjust or reset filters to restore the Pareto frontier.',
          'Muuda või lähtesta filtrid Pareto piiri taastamiseks.'
        ),
      };
    }

    const topPriceNum = getModelPrice(top, priceMetric) ?? 0;
    const topPrice = formatPrice(topPriceNum);
    const priceAxisTxt =
      priceMetric === 'input'
        ? pick(lang, 'input', 'sisend')
        : priceMetric === 'output'
          ? pick(lang, 'output', 'väljund')
          : pick(lang, 'blended', 'segahind');

    if (
      yAxisMetric === 'eci' &&
      openBest &&
      openBest.id !== top.id &&
      weightFilter !== 'open' &&
      weightFilter !== 'closed'
    ) {
      const openPriceNum = getModelPrice(openBest, priceMetric) ?? 0;
      const ratio = openPriceNum > 0 ? topPriceNum / openPriceNum : 0;
      const sharePct = ((getYVal(openBest) ?? 0) / (getYVal(top) ?? 1)) * 100;
      if (ratio >= 1.5) {
        const multTxt = ratio >= 10 ? `${Math.round(ratio)}×` : `${ratio.toFixed(1)}×`;
        return {
          activeHeadline: pick(
            lang,
            `${sharePct.toFixed(0)}% of peak ${activeScopeLabel} intelligence at ${multTxt} lower cost`,
            `${sharePct.toFixed(0)}% tippvõimekusest (${activeScopeLabel}) ${multTxt} odavamalt`
          ),
          activeSubheadline: pick(
            lang,
            `${openBest.name} (${formatPrice(openPriceNum)}/1M) vs ${top.name} (${topPrice}/1M) · ${fullFilteredModels.length} matching priced models (${priceAxisTxt})`,
            `${openBest.name} (${formatPrice(openPriceNum)}/1M) vs ${top.name} (${topPrice}/1M) · ${fullFilteredModels.length} sobivat hinnastatud mudelit (${priceAxisTxt})`
          ),
        };
      }
    }

    if (yAxisMetric === 'eki' && openBest && openBest.id !== top.id && weightFilter !== 'open') {
      return {
        activeHeadline: pick(
          lang,
          `${top.name} leads Estonian at ${formatScore(top)}`,
          `${top.name} juhib eesti keeles (${formatScore(top)})`
        ),
        activeSubheadline: pick(
          lang,
          `Open-weight ${openBest.name}: ${formatScore(openBest)} (${formatPrice(getModelPrice(openBest, priceMetric))}/1M) vs ${top.name} (${topPrice}/1M) · ${fullFilteredModels.length} EKI models`,
          `Avatud ${openBest.name}: ${formatScore(openBest)} (${formatPrice(getModelPrice(openBest, priceMetric))}/1M) vs ${top.name} (${topPrice}/1M) · ${fullFilteredModels.length} EKI mudelit`
        ),
      };
    }

    return {
      activeHeadline: pick(
        lang,
        `${top.name} leads ${activeScopeLabel} at ${metricShort} ${formatScore(top)} (${topPrice}/1M)`,
        `${top.name} juhib (${activeScopeLabel}): ${metricShort} ${formatScore(top)} (${topPrice}/1M)`
      ),
      activeSubheadline: pick(
        lang,
        `${fullFilteredModels.length} matching priced models · ${frontier.length} on Pareto frontier (${priceAxisTxt} price)`,
        `${fullFilteredModels.length} sobivat hinnastatud mudelit · ${frontier.length} Pareto piiril (${priceAxisTxt})`
      ),
    };
  }, [
    yAxisMetric,
    analyticalFilterActive,
    activeScopeLabel,
    storyHeadline,
    storySubheadline,
    frontier,
    fullFilteredModels.length,
    priceMetric,
    weightFilter,
    lang,
  ]);

  // F2: Compact desktop H=418 fits complete hero workbench + CTA inside true 16:9 1280×720 classroom projector
  const W = isMobile ? 360 : 980;
  const H = isMobile ? 314 : 418;
  const pad = isMobile
    ? { top: 44, right: 16, bottom: 44, left: 50 }
    : { top: 26, right: 48, bottom: 52, left: 68 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const { minLogX, maxLogX, minY, maxY, xTicks, yTicks } = useMemo(() => {
    const prices = filteredModels
      .map((m) => getModelPrice(m, priceMetric) ?? 1)
      .filter((p) => p > 0.005);
    const minP = prices.length ? Math.min(...prices) : 0.02;
    const maxP = prices.length ? Math.max(...prices) : 25;
    const xLo = Math.floor(Math.log10(Math.max(0.01, minP * 0.85)) * 10) / 10;
    const xHi = Math.ceil(Math.log10(Math.max(1, maxP * 1.25)) * 10) / 10;

    const yVals = filteredModels.map((m) => getYVal(m) ?? 0);
    const rawMinY = yVals.length ? Math.min(...yVals) : yAxisMetric === 'eki' ? 25 : 110;
    const rawMaxY = yVals.length ? Math.max(...yVals) : yAxisMetric === 'eki' ? 80 : 176;
    const floorCap = yAxisMetric === 'eki' ? 0 : 95;
    const yLo = Math.floor((Math.max(floorCap, rawMinY) - 4) / 10) * 10;
    const yHi = Math.ceil((rawMaxY + 3) / 5) * 5;

    const candidateXTicks = isMobile
      ? [0.05, 0.25, 1, 5, 25]
      : [0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 25, 50, 100];
    const xt = candidateXTicks.filter(
      (v) => Math.log10(v) >= xLo - 0.05 && Math.log10(v) <= xHi + 0.05
    );
    const yt: number[] = [];
    const step = isMobile ? (yHi - yLo > 45 ? 20 : 10) : yHi - yLo > 45 ? 10 : 5;
    for (let y = yLo; y <= yHi; y += step) yt.push(y);

    return {
      minLogX: xLo,
      maxLogX: xHi,
      minY: yLo,
      maxY: yHi,
      xTicks: xt,
      yTicks: yt,
    };
  }, [filteredModels, priceMetric, yAxisMetric, isMobile]);

  const xScale = (price: number) =>
    pad.left + ((Math.log10(price) - minLogX) / (maxLogX - minLogX || 1)) * plotW;

  const yScale = (val: number) =>
    pad.top + plotH - ((val - minY) / (maxY - minY || 1)) * plotH;

  const pointRadius = (m: ModelRecord, isFrontier: boolean, isSelected: boolean): number => {
    let base = isFrontier ? 6.5 : 4.6;
    if (scaleByContext && m.contextLength) {
      const logCtx = Math.log10(Math.max(32000, m.contextLength));
      base = 3.5 + (logCtx - 4.5) * 3.1;
      base = Math.max(3.8, Math.min(10.5, base));
    }
    return isSelected ? base + 2.5 : base;
  };

  const frontierPath = useMemo(() => {
    if (frontier.length < 2) return '';
    return frontier
      .map((m, idx) => {
        const x = xScale(getModelPrice(m, priceMetric)!);
        const y = yScale(getYVal(m)!);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [frontier, priceMetric, minLogX, maxLogX, minY, maxY, yAxisMetric, isMobile]);

  const frontierAreaPath = useMemo(() => {
    if (frontier.length < 2) return '';
    const pts = frontier.map((m) => ({
      x: xScale(getModelPrice(m, priceMetric)!),
      y: yScale(getYVal(m)!),
    }));
    const bottomY = pad.top + plotH;
    const topLeft = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    const line = pts.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const closing = `L ${pad.left + plotW} ${pts[pts.length - 1].y.toFixed(1)} L ${pad.left + plotW} ${bottomY} L ${pts[0].x.toFixed(1)} ${bottomY} Z`;
    return `${topLeft} ${line} ${closing}`;
  }, [frontier, priceMetric, minLogX, maxLogX, minY, maxY, yAxisMetric, isMobile]);

  // F3: Clean whitespace callout placement with 2D point-avoidance (zero line/dot overlap!)
  const calloutLabels = useMemo(() => {
    if (!showLabels || frontier.length === 0) return [];
    const chosen: ModelRecord[] = [];
    const addUnique = (m: ModelRecord | undefined) => {
      if (m && !chosen.some((c) => c.id === m.id)) chosen.push(m);
    };

    const sortedByY = [...frontier].sort((a, b) => (getYVal(b) ?? 0) - (getYVal(a) ?? 0));
    addUnique(sortedByY[0]);

    const bestOpen = selectTopOpenValueModel(
      frontier,
      fullFilteredModels,
      getYVal,
      priceMetric,
      1.5
    );
    addUnique(bestOpen ?? undefined);

    if (!isMobile) {
      const midClosed = frontier.find(
        (m) =>
          m.weightType === 'closed' &&
          m.id !== sortedByY[0]?.id &&
          (getModelPrice(m, priceMetric) ?? 0) >= 0.8 &&
          (getModelPrice(m, priceMetric) ?? 0) <= 5
      );
      addUnique(midClosed);

      const lowCostGood = frontier.find(
        (m) =>
          (getYVal(m) ?? 0) >= minY + (maxY - minY) * 0.45 &&
          (getModelPrice(m, priceMetric) ?? 99) < 0.15
      );
      addUnique(lowCostGood);
    }

    const avoidPts = filteredModels.map((m) => ({
      x: xScale(getModelPrice(m, priceMetric)!),
      y: yScale(getYVal(m)!),
    }));

    const candidates: LabelCandidate[] = chosen.map((m) => {
      const px = xScale(getModelPrice(m, priceMetric)!);
      const yVal = getYVal(m)!;
      const py = yScale(yVal);
      const isPeak = m.id === sortedByY[0]?.id;
      const isBestOpen = m.id === bestOpen?.id;
      const isLowCostOpen = !isPeak && !isBestOpen && m.weightType === 'open';
      const subtext =
        yAxisMetric === 'eki'
          ? `EKI ${yVal.toFixed(1)}% · ${formatPrice(getModelPrice(m, priceMetric))}`
          : `ECI ${yVal.toFixed(1)} · ${formatPrice(getModelPrice(m, priceMetric))}`;
      const estW = Math.min(
        W - 16,
        Math.max(m.name.length * (isMobile ? 7.6 : 8.4), subtext.length * (isMobile ? 7.1 : 7.8)) +
          (isMobile ? 16 : 22)
      );

      let side: 'left' | 'right' = px > pad.left + plotW * 0.48 ? 'left' : 'right';
      let labelY = py - 24;

      if (isMobile) {
        if (isPeak) {
          // Place peak leader cleanly in the 44px top headroom above plot ceiling
          side = px < pad.left + plotW * 0.42 ? 'right' : 'left';
          labelY = 16;
        } else {
          // Place open challenger cleanly in open vertical band below/clear of dots
          side = px > pad.left + plotW * 0.58 ? 'left' : 'right';
          labelY = Math.min(pad.top + plotH - 22, py + 72);
        }
      } else if (isPeak) {
        // Choose side based on actual estimated label pixel width to prevent edge clipping (F6)
        side = px + estW <= W - pad.right ? 'right' : 'left';
        labelY = Math.max(pad.top + 14, py - (side === 'right' ? 8 : 20));
      } else if (isBestOpen) {
        side = px - estW >= pad.left ? 'left' : 'right';
        labelY = py - 28;
      } else if (isLowCostOpen) {
        side = 'right';
        labelY = py + 26;
      } else {
        side = px - estW >= pad.left ? 'left' : 'right';
        labelY = py - 38;
      }

      // Final edge-safety flip if preferred side overflows SVG bounds (F6)
      if (side === 'left' && px - estW < 6 && px + estW <= W - 6) side = 'right';
      else if (side === 'right' && px + estW > W - 6 && px - estW >= 6) side = 'left';

      return {
        id: m.id,
        anchorX: px,
        anchorY: py,
        labelY,
        text: m.name,
        subtext,
        side,
        color: m.weightType === 'open' ? '#a32410' : '#0057b8',
      };
    });

    return resolveLabelCollisions(
      candidates,
      isMobile ? 34 : 38,
      isMobile ? 12 : pad.top + 16,
      pad.top + plotH - 20,
      avoidPts
    );
  }, [frontier, filteredModels, priceMetric, minLogX, maxLogX, minY, maxY, yAxisMetric, showLabels, isMobile]);

  const metricLabel =
    priceMetric === 'input'
      ? pick(lang, 'Input Price (USD / 1M tokens, log scale)', 'Sisendhind (USD / 1M tokenit, log-skaala)')
      : priceMetric === 'output'
        ? pick(lang, 'Output Price (USD / 1M tokens, log scale)', 'Väljundhind (USD / 1M tokenit, log-skaala)')
        : pick(lang, 'Blended 3:1 API Price (USD / 1M tokens, log scale)', '3:1 segahind (USD / 1M tokenit, log-skaala)');

  const selectedModel = selectedModelId
    ? models.find((m) => m.id === selectedModelId) ?? null
    : null;
  const selectedIsPlotted = selectedModel
    ? filteredModels.some((m) => m.id === selectedModel.id)
    : false;
  const selectedPrice = selectedModel ? getModelPrice(selectedModel, priceMetric) : null;

  const activeFilterSummary: string[] = [];
  if (yAxisMetric === 'eki') activeFilterSummary.push('EKI (%)');
  if (weightFilter !== 'all')
    activeFilterSummary.push(
      weightFilter === 'open'
        ? pick(lang, 'Open-weight', 'Avatud')
        : pick(lang, 'Closed-weight', 'Suletud')
    );
  if (blocFilter !== 'all') activeFilterSummary.push(localizeBloc(blocFilter, lang));
  if (labFilter !== 'all') activeFilterSummary.push(labFilter);
  if (eraFilter !== 'all')
    activeFilterSummary.push(
      eraFilter === '2026' ? '2026' : pick(lang, 'Last 6 mo', 'Viim. 6 kuud')
    );

  const pointAriaLabel = (m: ModelRecord) => {
    const yVal = getYVal(m);
    const scoreTxt =
      yAxisMetric === 'eki'
        ? `EKI ${yVal?.toFixed(1) ?? '—'}%`
        : `ECI ${m.eci.toFixed(1)}`;
    const priceTxt = formatPrice(getModelPrice(m, priceMetric));
    const weightTxt =
      m.weightType === 'open'
        ? pick(lang, 'open-weight', 'avatud kaaludega')
        : pick(lang, 'closed-weight', 'suletud kaaludega');
    const paretoTxt = frontierIds.has(m.id)
      ? pick(lang, ', Pareto optimal', ', Pareto optimaalne')
      : '';
    return `${m.name} (${m.organization}), ${scoreTxt}, ${priceTxt}/1M, ${weightTxt}${paretoTxt}`;
  };

  const handlePointFocus = (m: ModelRecord, el: Element) => {
    setFocusedPointId(m.id);
    setIsSvgFocusActive(true);
    if (!isCoarsePointer) {
      const rect = el.getBoundingClientRect();
      setHovered({ model: m, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    }
  };

  const handlePointKeyDown = (m: ModelRecord, e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectModel(selectedModelId === m.id ? null : m.id);
      return;
    }
    if (e.key === 'Escape') {
      setHovered(null);
      return;
    }
    const idx = orderedPoints.findIndex((pt) => pt.id === m.id);
    if (idx === -1 || orderedPoints.length === 0) return;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % orderedPoints.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + orderedPoints.length) % orderedPoints.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = orderedPoints.length - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      const nextModel = orderedPoints[nextIdx];
      setFocusedPointId(nextModel.id);
      pointRefs.current.get(nextModel.id)?.focus();
    }
  };

  const setPointRef = (id: string) => (el: SVGElement | null) => {
    if (el) pointRefs.current.set(id, el);
    else pointRefs.current.delete(id);
  };

  const focusedAnnouncement = useMemo(() => {
    const targetId = hovered?.model.id ?? focusedPointId;
    if (!targetId) return '';
    const m = orderedPoints.find((pt) => pt.id === targetId);
    return m ? pointAriaLabel(m) : '';
  }, [hovered, focusedPointId, orderedPoints, yAxisMetric, priceMetric, lang, frontierIds]);

  const mobileFilterSummary = `${yAxisMetric === 'eki' ? 'EKI' : 'ECI'} · ${
    weightFilter === 'all'
      ? pick(lang, 'All weights', 'Kõik')
      : weightFilter === 'open'
        ? pick(lang, 'Open', 'Avatud')
        : pick(lang, 'Closed', 'Suletud')
  } · ${blocFilter === 'all' ? pick(lang, 'All regions', 'Kõik riigid') : localizeBloc(blocFilter, lang)}`;

  const tooltipLeft = hovered
    ? hovered.x > window.innerWidth - 345
      ? Math.max(12, hovered.x - 328)
      : Math.max(12, hovered.x + 16)
    : 12;

  return (
    <section id="pareto-section" aria-labelledby="pareto-heading">
      {/* Matte Sign-Black Control Band */}
      <div
        className="dark-filter-strip"
        role="region"
        aria-label={pick(lang, 'Primary Pareto chart filters', 'Pareto graafiku põhifiltrid')}
      >
        <button
          type="button"
          className="mobile-filter-toggle"
          aria-expanded={mobileFiltersOpen}
          aria-controls="primary-filter-controls"
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
        >
          <span>
            <strong>{pick(lang, 'Filters:', 'Filtrid:')}</strong> {mobileFilterSummary}
          </span>
          <span className="mono">{mobileFiltersOpen ? '▴' : '▾'}</span>
        </button>

        <div
          id="primary-filter-controls"
          className={`dark-filter-strip-inner ${mobileFiltersOpen ? 'open' : ''}`}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 20px' }}>
            <div className="control-group">
              <span className="control-label">{pick(lang, 'Y-Axis', 'Y-telg')}</span>
              <div
                className="segmented"
                role="group"
                aria-label={pick(lang, 'Vertical axis metric', 'Y-telje mõõdik')}
              >
                <button
                  type="button"
                  className={`seg-btn ${yAxisMetric === 'eci' ? 'active' : ''}`}
                  aria-pressed={yAxisMetric === 'eci'}
                  onClick={() => onYAxisMetricChange('eci')}
                >
                  {pick(lang, 'Global ECI', 'Üldine ECI')}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${yAxisMetric === 'eki' ? 'active' : ''}`}
                  aria-pressed={yAxisMetric === 'eki'}
                  onClick={() => onYAxisMetricChange('eki')}
                >
                  {pick(lang, 'EKI Estonian', 'EKI eesti keel')}
                </button>
              </div>
            </div>

            <div className="control-group">
              <span className="control-label">{pick(lang, 'Weights', 'Kaalud')}</span>
              <div
                className="segmented"
                role="group"
                aria-label={pick(lang, 'Filter by weight licensing', 'Filtreeri kaalude tüübi järgi')}
              >
                {(
                  [
                    ['all', pick(lang, 'All', 'Kõik')],
                    ['open', pick(lang, 'Open', 'Avatud')],
                    ['closed', pick(lang, 'Closed', 'Suletud')],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`seg-btn ${weightFilter === val ? 'active' : ''}`}
                    aria-pressed={weightFilter === val}
                    onClick={() => onWeightFilterChange(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <span className="control-label">{pick(lang, 'Region', 'Piirkond')}</span>
              <div
                className="segmented"
                role="group"
                aria-label={pick(lang, 'Filter by region bloc', 'Filtreeri piirkonna järgi')}
              >
                {(
                  [
                    ['all', pick(lang, 'All', 'Kõik')],
                    ['USA', 'USA'],
                    ['China', pick(lang, 'China', 'Hiina')],
                    ['EU / Europe', pick(lang, 'EU', 'EL')],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`seg-btn ${blocFilter === val ? 'active' : ''}`}
                    aria-pressed={blocFilter === val}
                    onClick={() => onBlocFilterChange(val)}
                  >
                    {label}
                  </button>
                ))}
                {/* Show temporary active pill when deep-linked to non-top-3 bloc (F16) */}
                {(blocFilter === 'UAE & RoW' || blocFilter === 'India' || blocFilter === 'Russia') && (
                  <button
                    type="button"
                    className="seg-btn active"
                    aria-pressed={true}
                    onClick={() => onBlocFilterChange('all')}
                    title={pick(lang, 'Click to clear region filter', 'Klõpsa piirkonna filtri eemaldamiseks')}
                  >
                    {localizeBloc(blocFilter, lang)} ×
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="control-group">
            <button
              type="button"
              className="btn btn-sm"
              aria-expanded={showMoreOptions}
              aria-controls="pareto-more-controls"
              onClick={() => setShowMoreOptions((prev) => !prev)}
            >
              {pick(
                lang,
                `More options${secondaryActiveCount > 0 ? ` (${secondaryActiveCount} active)` : ''} ${showMoreOptions ? '▴' : '▾'}`,
                `Lisavalikud${secondaryActiveCount > 0 ? ` (${secondaryActiveCount} aktiivset)` : ''} ${showMoreOptions ? '▴' : '▾'}`
              )}
            </button>

            {anyFilterActive && (
              <button type="button" className="btn btn-sm btn-primary" onClick={resetAllFilters}>
                {pick(lang, 'Reset', 'Lähtesta')}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible secondary controls — split into 2 clear groups (F12) */}
      {showMoreOptions && (
        <div id="pareto-more-controls" className="controls-secondary">
          <div className="secondary-subgroup">
            <span className="secondary-subgroup-label">
              {pick(lang, 'Data Filters', 'Andmefiltrid')}
            </span>
            <div className="secondary-subgroup-items">
              <div className="control-group">
                <span className="control-label">{pick(lang, 'Release', 'Ilmunud')}</span>
                <div
                  className="segmented"
                  role="group"
                  aria-label={pick(lang, 'Filter by release window', 'Filtreeri ilmumisaja järgi')}
                >
                  {(
                    [
                      ['all', pick(lang, 'All Years', 'Kõik aastad')],
                      ['2026', '2026'],
                      ['6m', pick(lang, 'Last 6 mo', 'Viim. 6 kuud')],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`seg-btn ${eraFilter === val ? 'active' : ''}`}
                      aria-pressed={eraFilter === val}
                      onClick={() => onEraFilterChange(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="control-group">
                <span className="control-label">{pick(lang, 'Price Axis', 'Hinnatelg')}</span>
                <div
                  className="segmented"
                  role="group"
                  aria-label={pick(lang, 'Select price metric', 'Vali hinnamõõdik')}
                >
                  {(
                    [
                      ['blended', pick(lang, 'Blended 3:1', 'Segahind 3:1')],
                      ['input', pick(lang, 'Input', 'Sisend')],
                      ['output', pick(lang, 'Output', 'Väljund')],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`seg-btn ${priceMetric === val ? 'active' : ''}`}
                      aria-pressed={priceMetric === val}
                      onClick={() => onPriceMetricChange(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="control-group">
                <span className="control-label">{pick(lang, 'Lab', 'Labor')}</span>
                <select
                  className="cvi-select"
                  value={labFilter}
                  onChange={(e) => onLabFilterChange(e.target.value)}
                  aria-label={pick(lang, 'Filter by AI lab', 'Filtreeri labori järgi')}
                >
                  <option value="all">{pick(lang, 'All Labs', 'Kõik laborid')}</option>
                  {topLabs.map((lab) => (
                    <option key={lab} value={lab}>
                      {lab}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="secondary-subgroup">
            <span className="secondary-subgroup-label">
              {pick(lang, 'Chart Display', 'Graafiku kuva')}
            </span>
            <div className="secondary-subgroup-items">
              <div className="control-group">
                <span className="control-label">{pick(lang, 'Show', 'Näita')}</span>
                <div
                  className="segmented"
                  role="group"
                  aria-label={pick(lang, 'Point density preset', 'Punktide tihedus')}
                >
                  {(
                    [
                      ['top60', pick(lang, 'Top 60 + Pareto', 'Top 60 + Pareto')],
                      ['pareto', pick(lang, 'Pareto Only', 'Ainult Pareto')],
                      ['all', pick(lang, 'All', 'Kõik')],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`seg-btn ${density === val ? 'active' : ''}`}
                      aria-pressed={density === val}
                      onClick={() => onDensityChange(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="control-group">
                <span className="control-label">{pick(lang, 'Color', 'Värv')}</span>
                <div
                  className="segmented"
                  role="group"
                  aria-label={pick(lang, 'Color encoding mode', 'Värvikodeering')}
                >
                  {(
                    [
                      ['pareto', pick(lang, 'Pareto Story', 'Pareto lugu')],
                      ['bloc', pick(lang, 'By Superpower', 'Suurriigi järgi')],
                      ['weight', pick(lang, 'Open vs Closed', 'Avatud vs suletud')],
                      ['lab', pick(lang, 'By Lab', 'Labori järgi')],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`seg-btn ${highlightMode === val ? 'active' : ''}`}
                      aria-pressed={highlightMode === val}
                      onClick={() => onHighlightModeChange(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={showLabels}
                  onChange={(e) => onShowLabelsChange(e.target.checked)}
                />
                <span>{pick(lang, 'Labels', 'Sildid')}</span>
              </label>

              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={scaleByContext}
                  onChange={(e) => onScaleByContextChange(e.target.checked)}
                />
                <span>{pick(lang, 'Size by context', 'Suurus kontekstist')}</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Hero Workbench: Live Pareto Chart Left + Telemetry Board Right */}
      <div className="hero-workbench">
        <div className="hero-chart-pane">
          <div className="hero-chart-head">
            <div>
              <div className="section-head-row" style={{ marginBottom: 4 }}>
                <span className="gate-code-tag">01</span>
                <h1 id="pareto-heading" className="h1-title">
                  {activeHeadline}
                </h1>
              </div>
              <p className="section-subtitle">{activeSubheadline}</p>
            </div>
          </div>

          {/* Unified single legend strip directly below header border (F7) */}
          <div
            className="legend-strip unified-legend"
            aria-label={pick(lang, 'Chart visual encoding legend', 'Graafiku legend')}
          >
            <span className="legend-item">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <circle
                  cx="7"
                  cy="7"
                  r="4.5"
                  fill={highlightMode === 'bloc' || highlightMode === 'lab' ? '#3d4248' : '#0057b8'}
                  stroke="#111214"
                  strokeWidth="1.2"
                />
              </svg>
              {pick(lang, 'Closed', 'Suletud')}
            </span>
            <span className="legend-item">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path
                  d="M7 1.2 L12.8 7 L7 12.8 L1.2 7 Z"
                  fill={highlightMode === 'bloc' || highlightMode === 'lab' ? '#3d4248' : '#d9381e'}
                  stroke="#111214"
                  strokeWidth="1.2"
                />
              </svg>
              {pick(lang, 'Open', 'Avatud')}
            </span>
            <span className="legend-item">
              <span className="legend-swatch-line" />
              {pick(lang, `Pareto (${frontier.length})`, `Pareto (${frontier.length})`)}
            </span>

            {highlightMode === 'pareto' && (
              <span className="legend-item" style={{ color: 'var(--ink-secondary)' }}>
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4" fill="#828b96" />
                </svg>
                {yAxisMetric === 'eki'
                  ? pick(lang, 'Dominated (higher cost / lower EKI)', 'Domineeritud (kallim / madalam EKI)')
                  : pick(lang, 'Dominated (higher cost / lower ECI)', 'Domineeritud (kallim / madalam ECI)')}
              </span>
            )}
            {highlightMode === 'bloc' && (
              <>
                <span className="legend-item">
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <rect x="2" y="2" width="8" height="8" fill={BLOC_COLORS.USA} />
                  </svg>
                  USA
                </span>
                <span className="legend-item">
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <rect x="2" y="2" width="8" height="8" fill={BLOC_COLORS.China} />
                  </svg>
                  {pick(lang, 'China', 'Hiina')}
                </span>
                <span className="legend-item">
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <rect x="2" y="2" width="8" height="8" fill={BLOC_COLORS['EU / Europe']} />
                  </svg>
                  {pick(lang, 'EU / Europe', 'EL / Euroopa')}
                </span>
                <span className="legend-item">
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <rect x="2" y="2" width="8" height="8" fill="#555c65" />
                  </svg>
                  {pick(lang, 'UAE / Other', 'AÜE / muu')}
                </span>
              </>
            )}
            {highlightMode === 'lab' && (
              <>
                {TOP_LAB_PALETTE.map((lab) => (
                  <span key={lab.match} className="legend-item">
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                      <rect x="2" y="2" width="8" height="8" fill={lab.color} />
                    </svg>
                    {lab.label}
                  </span>
                ))}
                <span className="legend-item">
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <rect x="2" y="2" width="8" height="8" fill="#555c65" />
                  </svg>
                  {pick(lang, 'Other', 'Muu')}
                </span>
              </>
            )}
            {scaleByContext && (
              <span className="legend-item">
                <svg width="46" height="18" viewBox="0 0 46 18" aria-hidden="true">
                  <circle cx="6" cy="9" r="3.5" fill="none" stroke="#111214" strokeWidth="1.2" />
                  <circle cx="19" cy="9" r="5.5" fill="none" stroke="#111214" strokeWidth="1.2" />
                  <circle cx="36" cy="9" r="8" fill="none" stroke="#111214" strokeWidth="1.2" />
                </svg>
                {pick(lang, 'Context: 32K / 128K / 1M', 'Kontekst: 32K / 128K / 1M')}
              </span>
            )}
          </div>

          {/* Cross-view selection banner with full inline metadata for touch & keyboard (F7, F9, F15, F17) */}
          {selectedModel && (() => {
            const missingEki =
              yAxisMetric === 'eki' &&
              (selectedModel.benchmarks.eki_et === null ||
                selectedModel.benchmarks.eki_et === undefined);
            const unpriced = selectedPrice === null || selectedPrice <= 0.005;
            return (
              <div className="selection-banner" role="status" aria-live="polite">
                <div className="selection-banner-top">
                  <span>
                    {pick(lang, 'Selected:', 'Valitud:')} <strong>{selectedModel.name}</strong> (
                    {yAxisMetric === 'eki' && !missingEki
                      ? `EKI ${selectedModel.benchmarks.eki_et!.toFixed(1)}%`
                      : `ECI ${selectedModel.eci.toFixed(1)}`}{' '}
                    · <span className="mono">{formatPrice(selectedPrice)}</span>/1M ·{' '}
                    {selectedModel.weightType === 'open'
                      ? pick(lang, 'Open-weight', 'Avatud kaalud')
                      : pick(lang, 'Closed-weight', 'Suletud kaalud')}
                    )
                    {!selectedIsPlotted && (
                      <span style={{ fontWeight: 700 }}>
                        {' '}
                        —{' '}
                        {unpriced
                          ? pick(lang, 'unpriced (not plotted)', 'hind puudub (ei kuvata)')
                          : missingEki
                            ? pick(lang, 'no EKI score (not evaluated)', 'EKI skoor puudub')
                            : pick(lang, 'hidden by filters', 'peidetud filtritega')}
                      </span>
                    )}
                  </span>
                  <span style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap' }}>
                    {!selectedIsPlotted && !unpriced && missingEki && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => onYAxisMetricChange('eci')}
                      >
                        {pick(lang, 'Switch to Global ECI', 'Lülitu Üldisele ECI-le')}
                      </button>
                    )}
                    {!selectedIsPlotted && !unpriced && !missingEki && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={resetAllFilters}
                      >
                        {pick(lang, 'Show in chart', 'Näita graafikul')}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => scrollToSection('matrix-section')}
                    >
                      {pick(lang, 'Matrix ↓', 'Maatriks ↓')}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onSelectModel(null)}
                    >
                      {pick(lang, 'Clear (Esc)', 'Eemalda (Esc)')}
                    </button>
                  </span>
                </div>
                <div className="selection-meta-strip mono">
                  <span>
                    {pick(lang, '95% CI:', '95% usaldus:')}{' '}
                    {selectedModel.eciCiLow.toFixed(0)}–{selectedModel.eciCiHigh.toFixed(0)}
                  </span>
                  <span>
                    {pick(lang, 'In/Out:', 'Sis./välj.:')}{' '}
                    {formatPrice(selectedModel.inputPricePer1M)} /{' '}
                    {formatPrice(selectedModel.outputPricePer1M)}
                  </span>
                  <span>
                    {pick(lang, 'Context:', 'Kontekst:')}{' '}
                    {formatContext(selectedModel.contextLength)}
                  </span>
                  <span>{localizeBloc(getRegionBloc(selectedModel), lang)}</span>
                  {selectedModel.benchmarks.eki_et !== null &&
                    selectedModel.benchmarks.eki_et !== undefined && (
                      <span>EKI {selectedModel.benchmarks.eki_et.toFixed(1)}%</span>
                    )}
                  <span>{formatPriceSource(selectedModel.priceSource, lang)}</span>
                </div>
              </div>
            );
          })()}

          {/* Screen-reader live announcement for keyboard-focused points (F2) */}
          <div className="sr-only" role="status" aria-live="polite">
            {focusedAnnouncement}
          </div>

        {filteredModels.length === 0 ? (
          <div className="empty-plot-state" role="status">
            <h3 className="h3-title">
              {pick(lang, 'No models match these filters', 'Ükski mudel ei vasta neile filtritele')}
            </h3>
            <p>
              {pick(
                lang,
                `Active filters (${activeFilterSummary.join(', ') || 'current selection'}) returned 0 priced models.`,
                `Aktiivsed filtrid (${activeFilterSummary.join(', ') || 'praegune valik'}) tagastasid 0 hinnastatud mudelit.`
              )}
            </p>
            <button type="button" className="btn btn-primary" onClick={resetAllFilters}>
              {pick(lang, 'Reset all filters', 'Lähtesta kõik filtrid')}
            </button>
          </div>
        ) : (
          <div className="chart-wrapper">
            <svg
              className="pareto-svg"
              viewBox={`0 0 ${W} ${H}`}
              role="group"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setIsSvgFocusActive(false);
                  setHovered(null);
                }
              }}
              aria-label={
                yAxisMetric === 'eki'
                  ? pick(
                      lang,
                      'Scatter plot comparing EKI Estonian benchmark score against API token price on a logarithmic scale with Pareto frontier',
                      'Hajuvusgraafik: EKI eesti keele skoor vs API tokenihind logaritmskaalal koos Pareto piiriga'
                    )
                  : pick(
                      lang,
                      'Scatter plot comparing Epoch Capabilities Index against API token price on a logarithmic scale with Pareto frontier',
                      'Hajuvusgraafik: Epoch Capabilities Index vs API tokenihind logaritmskaalal koos Pareto piiriga'
                    )
              }
            >
              <defs>
                <linearGradient id="frontierAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0057b8" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#0057b8" stopOpacity="0.00" />
                </linearGradient>
              </defs>

              {yTicks.map((y) => {
                const py = yScale(y);
                return (
                  <g key={y}>
                    <line
                      x1={pad.left}
                      y1={py}
                      x2={W - pad.right}
                      y2={py}
                      stroke="#e3e6ea"
                      strokeWidth={1.2}
                    />
                    <text
                      x={pad.left - 8}
                      y={py + 4}
                      textAnchor="end"
                      fontFamily="Chivo Mono, monospace"
                      fontSize={isMobile ? 12 : 13.5}
                      fontWeight={600}
                      fill="#111214"
                    >
                      {yAxisMetric === 'eki' ? `${y}%` : y}
                    </text>
                  </g>
                );
              })}

              {frontierAreaPath && <path d={frontierAreaPath} fill="url(#frontierAreaGrad)" />}

              {xTicks.map((v) => {
                const px = xScale(v);
                return (
                  <g key={v}>
                    <line
                      x1={px}
                      y1={pad.top + plotH}
                      x2={px}
                      y2={pad.top + plotH + 6}
                      stroke="#111214"
                      strokeWidth={1.5}
                    />
                    <line
                      x1={px}
                      y1={pad.top}
                      x2={px}
                      y2={pad.top + plotH}
                      stroke="#f1f3f5"
                      strokeWidth={1}
                    />
                    <text
                      x={px}
                      y={pad.top + plotH + (isMobile ? 18 : 22)}
                      textAnchor="middle"
                      fontFamily="Chivo Mono, monospace"
                      fontSize={isMobile ? 12 : 13.5}
                      fontWeight={600}
                      fill="#111214"
                    >
                      {formatPriceShort(v)}
                    </text>
                  </g>
                );
              })}

              <line
                x1={pad.left}
                y1={pad.top + plotH}
                x2={W - pad.right}
                y2={pad.top + plotH}
                stroke="#111214"
                strokeWidth={2.2}
              />

              {!isMobile && (
                <text
                  x={pad.left + 8}
                  y={pad.top + 14}
                  fontFamily="Archivo, sans-serif"
                  fontSize={14}
                  fontWeight={700}
                  fill="#3d4248"
                >
                  ↖ {pick(lang, 'Higher capability, lower cost', 'Suurem võimekus, madalam hind')}
                </text>
              )}

              {frontierPath && (
                <path
                  d={frontierPath}
                  fill="none"
                  stroke="#111214"
                  strokeWidth={2.8}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}

              {/* Non-frontier context points */}
              {filteredModels
                .filter((m) => !frontierIds.has(m.id) && m.id !== selectedModelId)
                .map((m) => {
                  const p = getModelPrice(m, priceMetric)!;
                  const cx = xScale(p);
                  const cy = yScale(getYVal(m)!);
                  const r = pointRadius(m, false, false);
                  let fill = '#828b96';
                  let opacity = hovered ? 0.22 : 0.85;
                  if (highlightMode === 'weight') {
                    fill = m.weightType === 'open' ? '#d9381e' : '#0057b8';
                    opacity = hovered ? 0.2 : 0.65;
                  } else if (highlightMode === 'bloc') {
                    fill = getBlocColor(m);
                    opacity = hovered ? 0.2 : 0.72;
                  } else if (highlightMode === 'lab') {
                    fill = getLabColor(m.organization);
                    opacity = hovered ? 0.2 : 0.7;
                  }

                  const isFocused = isSvgFocusActive && focusedPointId === m.id;
                  return (
                    <g
                      key={m.id}
                      ref={setPointRef(m.id)}
                      className="chart-point"
                      tabIndex={m.id === activeTabPointId ? 0 : -1}
                      role="button"
                      aria-label={pointAriaLabel(m)}
                      onMouseEnter={(e) => {
                        if (!isCoarsePointer) setHovered({ model: m, x: e.clientX, y: e.clientY });
                      }}
                      onMouseMove={(e) => {
                        if (!isCoarsePointer) setHovered({ model: m, x: e.clientX, y: e.clientY });
                      }}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={(e) => handlePointFocus(m, e.currentTarget)}
                      onBlur={() => setHovered(null)}
                      onKeyDown={(e) => handlePointKeyDown(m, e)}
                      onClick={() => onSelectModel(m.id)}
                    >
                      {/* Invisible WCAG-safe hit circle for mobile thumb taps (F3) */}
                      <circle cx={cx} cy={cy} r={isMobile ? 16 : 9} fill="transparent" />
                      {isFocused && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r + 5}
                          fill="none"
                          stroke="#0057b8"
                          strokeWidth={2.5}
                          pointerEvents="none"
                        />
                      )}
                      {m.weightType === 'open' ? (
                        <path
                          d={diamondPath(cx, cy, r)}
                          fill={fill}
                          fillOpacity={opacity}
                          stroke="#ffffff"
                          strokeWidth={0.9}
                          pointerEvents="none"
                        />
                      ) : (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r}
                          fill={fill}
                          fillOpacity={opacity}
                          stroke="#ffffff"
                          strokeWidth={0.9}
                          pointerEvents="none"
                        />
                      )}
                    </g>
                  );
                })}

              {/* Frontier & selected points */}
              {filteredModels
                .filter((m) => frontierIds.has(m.id) || m.id === selectedModelId)
                .map((m) => {
                  const p = getModelPrice(m, priceMetric)!;
                  const cx = xScale(p);
                  const cy = yScale(getYVal(m)!);
                  const isSelected = m.id === selectedModelId;
                  const isFocused = isSvgFocusActive && focusedPointId === m.id;
                  const r = pointRadius(m, frontierIds.has(m.id), isSelected);
                  const baseFill =
                    highlightMode === 'lab'
                      ? getLabColor(m.organization)
                      : highlightMode === 'bloc'
                        ? getBlocColor(m)
                        : m.weightType === 'open'
                          ? '#d9381e'
                          : '#0057b8';
                  const strokeColor = isSelected ? '#f5c400' : '#111214';
                  const strokeW = isSelected ? 3 : 1.6;

                  return (
                    <g
                      key={m.id}
                      ref={setPointRef(m.id)}
                      className="chart-point"
                      tabIndex={m.id === activeTabPointId ? 0 : -1}
                      role="button"
                      aria-label={pointAriaLabel(m)}
                      onMouseEnter={(e) => {
                        if (!isCoarsePointer) setHovered({ model: m, x: e.clientX, y: e.clientY });
                      }}
                      onMouseMove={(e) => {
                        if (!isCoarsePointer) setHovered({ model: m, x: e.clientX, y: e.clientY });
                      }}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={(e) => handlePointFocus(m, e.currentTarget)}
                      onBlur={() => setHovered(null)}
                      onKeyDown={(e) => handlePointKeyDown(m, e)}
                      onClick={() => onSelectModel(m.id)}
                    >
                      {/* Invisible ~44px WCAG touch hit circle for mobile frontier taps (F11) */}
                      <circle cx={cx} cy={cy} r={isMobile ? 22 : 11} fill="transparent" />
                      {isFocused && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r + 5}
                          fill="none"
                          stroke="#0057b8"
                          strokeWidth={2.5}
                          pointerEvents="none"
                        />
                      )}
                      {isSelected && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r + 6}
                          fill="#f5c400"
                          fillOpacity={0.35}
                          stroke="#111214"
                          strokeWidth={1.8}
                          pointerEvents="none"
                        />
                      )}
                      {m.weightType === 'open' ? (
                        <path
                          d={diamondPath(cx, cy, r + 1)}
                          fill={baseFill}
                          stroke={strokeColor}
                          strokeWidth={strokeW}
                          pointerEvents="none"
                        />
                      ) : (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r}
                          fill={baseFill}
                          stroke={strokeColor}
                          strokeWidth={strokeW}
                          pointerEvents="none"
                        />
                      )}
                    </g>
                  );
                })}

              {calloutLabels.map((lbl) => {
                const gap = isMobile ? 12 : 16;
                const estTextW = Math.min(
                  W - 12,
                  Math.max(
                    lbl.text.length * (isMobile ? 7.4 : 8.2),
                    lbl.subtext.length * (isMobile ? 6.9 : 7.6)
                  )
                );
                const rawTx = lbl.side === 'left' ? lbl.anchorX - gap : lbl.anchorX + gap;
                const tx =
                  lbl.side === 'left'
                    ? Math.min(W - 6, Math.max(estTextW + 4, rawTx))
                    : Math.max(6, Math.min(W - estTextW - 4, rawTx));
                const anchor = lbl.side === 'left' ? 'end' : 'start';
                const lineEndX = lbl.side === 'left' ? tx + 4 : tx - 4;
                return (
                  <g key={lbl.id} pointerEvents="none">
                    <line
                      x1={lbl.anchorX}
                      y1={lbl.anchorY}
                      x2={lineEndX}
                      y2={lbl.labelY}
                      stroke="#555c65"
                      strokeWidth={1.1}
                    />
                    <text
                      x={tx}
                      y={lbl.labelY - 1}
                      textAnchor={anchor}
                      fontFamily="Archivo, sans-serif"
                      fontSize={isMobile ? 12.5 : 14}
                      fontWeight={800}
                      fill={lbl.color}
                      stroke="#ffffff"
                      strokeWidth={4}
                      paintOrder="stroke"
                    >
                      {lbl.text}
                    </text>
                    <text
                      x={tx}
                      y={lbl.labelY + (isMobile ? 13 : 15)}
                      textAnchor={anchor}
                      fontFamily="Chivo Mono, monospace"
                      fontSize={isMobile ? 12 : 13.5}
                      fontWeight={600}
                      fill="#111214"
                      stroke="#ffffff"
                      strokeWidth={3.5}
                      paintOrder="stroke"
                    >
                      {lbl.subtext}
                    </text>
                  </g>
                );
              })}

              <text
                x={pad.left + plotW / 2}
                y={H - (isMobile ? 6 : 12)}
                textAnchor="middle"
                fontFamily="Archivo, sans-serif"
                fontSize={isMobile ? 12 : 14}
                fontWeight={700}
                fill="#111214"
              >
                {isMobile
                  ? priceMetric === 'input'
                    ? pick(lang, 'Input ($/1M, log)', 'Sisend ($/1M, log)')
                    : priceMetric === 'output'
                      ? pick(lang, 'Output ($/1M, log)', 'Väljund ($/1M, log)')
                      : pick(lang, 'Blended 3:1 ($/1M, log)', 'Segahind 3:1 ($/1M, log)')
                  : metricLabel}
              </text>
              <text
                transform={`translate(${isMobile ? 12 : 19} ${pad.top + plotH / 2}) rotate(-90)`}
                textAnchor="middle"
                fontFamily="Archivo, sans-serif"
                fontSize={isMobile ? 12 : 14}
                fontWeight={700}
                fill="#111214"
              >
                {yAxisMetric === 'eki'
                  ? pick(lang, 'EKI Estonian (%)', 'EKI eesti keel (%)')
                  : isMobile
                    ? pick(lang, 'ECI Score', 'ECI skoor')
                    : 'Epoch Capabilities Index (ECI)'}
              </text>
            </svg>
          </div>
        )}

        <div className="chart-footnote">
          <span>
            {lang === 'en' ? (
              <>
                Showing <strong>{filteredModels.length}</strong> of{' '}
                <strong>{totalPricedForMetric}</strong> priced models (
                {density === 'top60'
                  ? `Top 60 + all ${frontier.length} Pareto`
                  : density === 'pareto'
                    ? 'Pareto frontier only'
                    : 'all matching'}
                ; {unpricedCountForMetric} unpriced {yAxisMetric === 'eki' ? 'EKI' : 'ECI'} omitted).{' '}
                ECI = Epoch AI composite difficulty index (higher = stronger).{' '}
                Pareto = highest score for its price.{' '}
                {isCoarsePointer
                  ? 'Tap a point to inspect.'
                  : 'Use Arrow keys or click to sync.'}
              </>
            ) : (
              <>
                Kuvatakse <strong>{filteredModels.length}</strong> /{' '}
                <strong>{totalPricedForMetric}</strong> hinnastatud mudelist (
                {density === 'top60'
                  ? `Top 60 + kõik ${frontier.length} Pareto`
                  : density === 'pareto'
                    ? 'ainult Pareto piir'
                    : 'kõik sobivad'}
                ; {unpricedCountForMetric} hinnastamata {yAxisMetric === 'eki' ? 'EKI' : 'ECI'}{' '}
                mudelit välja jäetud). ECI = Epoch AI koondindeks (suurem = võimekam). Pareto = oma
                hinna kohta parim skoor.{' '}
                {isCoarsePointer
                  ? 'Puuduta punkti detailide nägemiseks.'
                  : 'Kasuta nooleklahve või klõpsa sünkroonimiseks.'}
              </>
            )}
          </span>
          <span>
            {pick(lang, 'Blended price =', 'Segahind =')}{' '}
            <span className="mono">
              {pick(lang, '(3 × Input + Output) / 4', '(3 × sisend + väljund) / 4')}
            </span>{' '}
            ·{' '}
            {pick(
              lang,
              'Y-axis truncated to active range (non-zero baseline noted).',
              'Y-telg lõigatud aktiivsesse vahemikku (mitte-null algus).'
            )}
          </span>
        </div>
        </div>
        {sideBoard}
      </div>

      {hovered && !isCoarsePointer && (
        <div
          className="floating-tooltip"
          style={{
            left: tooltipLeft,
            top: Math.max(12, Math.min(window.innerHeight - 335, hovered.y - 16)),
          }}
        >
          <div className="tt-head">
            <div>
              <div className="tt-name">{hovered.model.name}</div>
              <div className="tt-org">
                {hovered.model.organization} · {formatDateShort(hovered.model.releaseDate, lang)}
              </div>
            </div>
            <span
              className={`badge ${hovered.model.weightType === 'open' ? 'badge-open' : 'badge-closed'}`}
            >
              {hovered.model.weightType === 'open'
                ? pick(lang, 'Open', 'Avatud')
                : pick(lang, 'Closed', 'Suletud')}
            </span>
          </div>

          <div className="tt-grid">
            <span className="tt-key">{pick(lang, 'ECI Score (95% CI)', 'ECI skoor (95% usaldus)')}</span>
            <span className="tt-val">
              {hovered.model.eci.toFixed(1)} ({hovered.model.eciCiLow.toFixed(0)}–
              {hovered.model.eciCiHigh.toFixed(0)})
            </span>
            <span className="tt-key">{pick(lang, 'Blended (3:1) / 1M', 'Segahind (3:1) / 1M')}</span>
            <span className="tt-val">{formatPrice(hovered.model.blendedPricePer1M)}</span>
            <span className="tt-key">{pick(lang, 'Input / Output / 1M', 'Sisend / väljund / 1M')}</span>
            <span className="tt-val">
              {formatPrice(hovered.model.inputPricePer1M)} /{' '}
              {formatPrice(hovered.model.outputPricePer1M)}
            </span>
            <span className="tt-key">{pick(lang, 'Context Window', 'Kontekstiaken')}</span>
            <span className="tt-val">{formatContext(hovered.model.contextLength)}</span>
            <span className="tt-key">{pick(lang, 'Region / Origin', 'Piirkond / päritolu')}</span>
            <span className="tt-val">
              {localizeBloc(getRegionBloc(hovered.model), lang)}
              {isJointCountry(hovered.model) ? pick(lang, ' (joint)', ' (ühismudel)') : ''}
            </span>
            {hovered.model.benchmarks.eki_et !== null &&
              hovered.model.benchmarks.eki_et !== undefined && (
                <>
                  <span className="tt-key">{pick(lang, 'EKI Estonian', 'EKI eesti keel')}</span>
                  <span className="tt-val">
                    {hovered.model.benchmarks.eki_et.toFixed(1)}%
                  </span>
                </>
              )}
            <span className="tt-key">{pick(lang, 'Price Source', 'Hinna allikas')}</span>
            <span className="tt-val">{formatPriceSource(hovered.model.priceSource, lang)}</span>
            {frontierIds.has(hovered.model.id) && (
              <>
                <span className="tt-key">{pick(lang, 'Status', 'Staatus')}</span>
                <span className="tt-val" style={{ color: '#f5c400' }}>
                  {pick(lang, 'Pareto Optimal', 'Pareto optimaalne')}
                </span>
              </>
            )}
          </div>
          <div className="tt-hint">
            {pick(
              lang,
              'Click to highlight in Capability Matrix ↓',
              'Klõpsa, et tõsta maatriksis esile ↓'
            )}
          </div>
        </div>
      )}
    </section>
  );
};
