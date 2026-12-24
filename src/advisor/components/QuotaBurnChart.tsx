import React, { useEffect, useMemo, useState } from 'react';
import { type Lang, pick } from '../../i18n/lang';
import type { ModelRecord } from '../../types/llm';
import { formatPrice, formatPriceShort } from '../../utils/format';
import {
  burnTierLabel,
  CHINA_SPOTLIGHT_MODELS,
  computeEffortBurnRate,
  EFFORT_META,
  type EffortMode,
  estimateTurnsForEffort,
  findModelByName,
  type FocusedProviderFilter,
  formatBurnSpeed,
  isChinaProvider,
  PROVIDER_TIER_PAIRS,
  type ProviderKey,
  type ReasoningEffort,
} from '../data/plans';
import { localizeBurnTier } from '../data/planTranslations';

interface QuotaBurnChartProps {
  lang: Lang;
  models: ModelRecord[];
  focusedProvider: FocusedProviderFilter;
  onFocusProviderChange: (p: FocusedProviderFilter) => void;
}

type YMetric = 'eci' | 'eki';
type XMetric = 'burn' | 'turns' | 'price';
type PriceCeiling = 'all' | '4' | '1';
type PresetKey = 'top3' | 'china' | 'budget' | 'all' | 'custom';

const SHORT_LABEL: Record<string, string> = {
  openai: 'ChatGPT',
  anthropic: 'Claude',
  google: 'Gemini',
  xai: 'Grok',
  meta: 'Meta',
  mistral: 'Mistral',
  glm: 'GLM',
  deepseek: 'DeepSeek',
};

const TOP3_SET: ProviderKey[] = ['openai', 'anthropic', 'google'];
const CHINA_SET: ProviderKey[] = ['deepseek', 'glm'];
const BUDGET_SET: ProviderKey[] = ['mistral', 'deepseek', 'glm', 'meta', 'xai'];

// ---------------------------------------------------------------------------
// Deterministic 2D bounding-box label placement solver
// Eliminates label-vs-label, label-vs-dot, and label-vs-arrow collisions
// ---------------------------------------------------------------------------
interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface Pt {
  x: number;
  y: number;
  r: number;
}

interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface PlacementRequest {
  id: string;
  groupKey: string;
  kind: 'text' | 'pill';
  anchorX: number;
  anchorY: number;
  text: string;
  fontSize: number;
  fontWeight: number;
  fontFamily: string;
  color: string;
  strokeColor?: string;
  priority: number;
  preferredSide?: 'left' | 'right' | 'top' | 'bottom';
  opacity?: number;
}

interface PlacedLabel extends PlacementRequest {
  box: Box;
  cx: number;
  cy: number;
  textX: number;
  textY: number;
  anchor: 'start' | 'middle' | 'end';
  needsLeader: boolean;
}

function boxOverlapArea(a: Box, b: Box, margin = 0): number {
  const ox = Math.min(a.x2 + margin, b.x2) - Math.max(a.x1 - margin, b.x1);
  const oy = Math.min(a.y2 + margin, b.y2) - Math.max(a.y1 - margin, b.y1);
  return ox > 0 && oy > 0 ? ox * oy : 0;
}

function pointHitsBox(pt: Pt, b: Box, pad = 6): boolean {
  const cx = Math.max(b.x1 - pad, Math.min(pt.x, b.x2 + pad));
  const cy = Math.max(b.y1 - pad, Math.min(pt.y, b.y2 + pad));
  return Math.hypot(pt.x - cx, pt.y - cy) < pt.r + 3;
}

function segSamplesHitBox(seg: Seg, b: Box): number {
  let hits = 0;
  const steps = 12;
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const x = seg.x1 + (seg.x2 - seg.x1) * t;
    const y = seg.y1 + (seg.y2 - seg.y1) * t;
    if (x >= b.x1 - 2 && x <= b.x2 + 2 && y >= b.y1 - 2 && y <= b.y2 + 2) {
      hits += 1;
    }
  }
  return hits;
}

function estimateBoxSize(req: PlacementRequest): { w: number; h: number } {
  const charFactor = req.fontFamily.includes('Mono') ? 0.63 : 0.56;
  const padX = req.kind === 'pill' ? 14 : 8;
  const padY = req.kind === 'pill' ? 7 : 5;
  return {
    w: Math.max(req.kind === 'pill' ? 40 : 28, req.text.length * req.fontSize * charFactor + padX),
    h: req.fontSize + padY,
  };
}

function placeLabelsNonOverlapping(
  requests: PlacementRequest[],
  points: Pt[],
  segments: Seg[],
  bounds: Box
): PlacedLabel[] {
  const sorted = [...requests].sort((a, b) => b.priority - a.priority);
  const occupied: Box[] = [];
  const placed: PlacedLabel[] = [];

  for (const req of sorted) {
    const { w, h } = estimateBoxSize(req);
    const gap = req.kind === 'pill' ? 6 : 11;

    // Generate candidate boxes relative to anchor
    const rawOffsets: Array<{ dx: number; dy: number; side: 'left' | 'right' | 'top' | 'bottom'; rank: number }> = [];
    const pref = req.preferredSide ?? 'left';

    const baseCandidates: Array<{ dx: number; dy: number; side: 'left' | 'right' | 'top' | 'bottom' }> = [
      { dx: -w - gap, dy: -h / 2, side: 'left' },
      { dx: gap, dy: -h / 2, side: 'right' },
      { dx: -w / 2, dy: -h - gap, side: 'top' },
      { dx: -w / 2, dy: gap, side: 'bottom' },
      { dx: -w * 0.85, dy: -h - gap - 4, side: 'top' },
      { dx: -w * 0.15, dy: -h - gap - 4, side: 'top' },
      { dx: -w * 0.85, dy: gap + 4, side: 'bottom' },
      { dx: -w * 0.15, dy: gap + 4, side: 'bottom' },
      // Secondary staggered bands for crowded regions
      { dx: -w - gap, dy: -h - 14, side: 'left' },
      { dx: -w - gap, dy: 14, side: 'left' },
      { dx: gap, dy: -h - 14, side: 'right' },
      { dx: gap, dy: 14, side: 'right' },
      { dx: -w / 2, dy: -h - gap - 22, side: 'top' },
      { dx: -w / 2, dy: gap + 22, side: 'bottom' },
      { dx: -w / 2, dy: -h - gap - 40, side: 'top' },
      { dx: -w / 2, dy: gap + 40, side: 'bottom' },
    ];

    if (req.kind === 'pill') {
      // Pill badges try centered directly above/below the arrow midpoint first
      baseCandidates.unshift(
        { dx: -w / 2, dy: -h - 5, side: 'top' },
        { dx: -w / 2, dy: 5, side: 'bottom' }
      );
    }

    baseCandidates.forEach((c, idx) => {
      rawOffsets.push({
        ...c,
        rank: c.side === pref ? idx * 0.6 : idx + 2,
      });
    });

    let bestScore = Infinity;
    let bestBox: Box = {
      x1: req.anchorX - w / 2,
      y1: req.anchorY - h - gap,
      x2: req.anchorX + w / 2,
      y2: req.anchorY - gap,
    };

    for (const cand of rawOffsets) {
      let x1 = req.anchorX + cand.dx;
      let y1 = req.anchorY + cand.dy;
      x1 = Math.max(bounds.x1, Math.min(x1, bounds.x2 - w));
      y1 = Math.max(bounds.y1, Math.min(y1, bounds.y2 - h));
      const box: Box = { x1, y1, x2: x1 + w, y2: y1 + h };

      let score = cand.rank * 6;

      // 1. Massive penalty for overlapping any already placed label
      for (const occ of occupied) {
        const area = boxOverlapArea(box, occ, 6);
        if (area > 0) score += 100000 + area * 80;
      }

      // 2. High penalty for covering any plotted data point
      for (const pt of points) {
        if (pointHitsBox(pt, box, 5)) score += 12000;
      }

      // 3. Moderate penalty for sitting on top of arrow lines (smaller for pills meant to sit near midpoint)
      const segWeight = req.kind === 'pill' ? 180 : 2200;
      for (const seg of segments) {
        const hits = segSamplesHitBox(seg, box);
        if (hits > 0) score += segWeight * hits;
      }

      // 4. Gentle distance tie-breaker so labels stay close to their marker
      const bx = (box.x1 + box.x2) / 2;
      const by = (box.y1 + box.y2) / 2;
      score += Math.hypot(bx - req.anchorX, by - req.anchorY) * 0.45;

      if (score < bestScore) {
        bestScore = score;
        bestBox = box;
      }
    }

    occupied.push(bestBox);
    const cx = (bestBox.x1 + bestBox.x2) / 2;
    const cy = (bestBox.y1 + bestBox.y2) / 2;
    const dist = Math.hypot(cx - req.anchorX, cy - req.anchorY);
    const nearestEdgeX = Math.max(bestBox.x1, Math.min(req.anchorX, bestBox.x2));
    const nearestEdgeY = Math.max(bestBox.y1, Math.min(req.anchorY, bestBox.y2));
    const edgeDist = Math.hypot(nearestEdgeX - req.anchorX, nearestEdgeY - req.anchorY);

    placed.push({
      ...req,
      box: bestBox,
      cx,
      cy,
      textX: cx,
      textY: cy + req.fontSize * 0.35,
      anchor: 'middle',
      needsLeader: req.kind === 'text' && edgeDist > 18 && dist > 26,
    });
  }

  return placed;
}

export const QuotaBurnChart: React.FC<QuotaBurnChartProps> = ({
  lang,
  models,
  focusedProvider,
  onFocusProviderChange,
}) => {
  const [selectedProviders, setSelectedProviders] = useState<Set<ProviderKey>>(
    () => new Set<ProviderKey>(TOP3_SET)
  );
  const [preset, setPreset] = useState<PresetKey>('top3');
  const [yMetric, setYMetric] = useState<YMetric>('eci');
  const [xMetric, setXMetric] = useState<XMetric>('burn');
  const [effortMode, setEffortMode] = useState<EffortMode>('light');
  const [priceCeiling, setPriceCeiling] = useState<PriceCeiling>('all');
  const [showMidTiers, setShowMidTiers] = useState<boolean>(false);
  const [showSavingsLabels, setShowSavingsLabels] = useState<boolean>(false);
  const [showMoreOptions, setShowMoreOptions] = useState<boolean>(false);
  const [hoveredProvider, setHoveredProvider] = useState<string | null>(null);
  const [pinnedProvider, setPinnedProvider] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(max-width: 640px)').matches)
  );
  const [hovered, setHovered] = useState<{
    model: ModelRecord;
    providerLabel: string;
    role: 'sweet' | 'heavy' | 'mid';
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 640px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && pinnedProvider) {
        setPinnedProvider(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pinnedProvider]);

  useEffect(() => {
    if (focusedProvider === 'all') return;
    setPinnedProvider(null);
    if (focusedProvider === 'china') {
      setSelectedProviders(new Set<ProviderKey>(CHINA_SET));
      setPreset('china');
    } else {
      setSelectedProviders(new Set<ProviderKey>([focusedProvider]));
      setPreset('custom');
    }
  }, [focusedProvider]);

  const applyPreset = (key: Exclude<PresetKey, 'custom'>) => {
    setPreset(key);
    setPinnedProvider(null);
    onFocusProviderChange(key === 'china' ? 'china' : 'all');
    if (key === 'top3') {
      setSelectedProviders(new Set<ProviderKey>(TOP3_SET));
      setPriceCeiling('all');
    } else if (key === 'china') {
      setSelectedProviders(new Set<ProviderKey>(CHINA_SET));
      setPriceCeiling('all');
    } else if (key === 'budget') {
      setSelectedProviders(new Set<ProviderKey>(BUDGET_SET));
      setPriceCeiling('4');
    } else {
      setSelectedProviders(new Set<ProviderKey>(PROVIDER_TIER_PAIRS.map((p) => p.provider)));
      setPriceCeiling('all');
    }
  };

  const toggleProvider = (p: ProviderKey) => {
    setPreset('custom');
    setPinnedProvider(null);
    setSelectedProviders((prev) => {
      const next = new Set(prev);
      if (next.has(p)) {
        if (next.size > 1) next.delete(p);
      } else {
        next.add(p);
      }
      return next;
    });
  };

  const resetControls = () => {
    setPreset('top3');
    setSelectedProviders(new Set<ProviderKey>(TOP3_SET));
    setYMetric('eci');
    setXMetric('burn');
    setEffortMode('light');
    setPriceCeiling('all');
    setShowMidTiers(false);
    setShowSavingsLabels(false);
    setPinnedProvider(null);
    onFocusProviderChange('all');
  };

  const secondaryActiveCount =
    (xMetric !== 'burn' ? 1 : 0) +
    (priceCeiling !== 'all' ? 1 : 0) +
    (showMidTiers ? 1 : 0) +
    (showSavingsLabels ? 1 : 0) +
    (preset === 'custom' ? 1 : 0);

  const anyFilterModified =
    preset !== 'top3' ||
    yMetric !== 'eci' ||
    effortMode !== 'light' ||
    pinnedProvider !== null ||
    secondaryActiveCount > 0;

  const activeEffort: ReasoningEffort = effortMode === 'compare' ? 'light' : effortMode;
  const isCompareMode = effortMode === 'compare';
  const focusKey = hoveredProvider ?? pinnedProvider;

  const getY = (m: ModelRecord): number | null => {
    if (yMetric === 'eki') {
      const v = m.benchmarks.eki_et;
      return v === null || v === undefined ? null : v;
    }
    return m.eci;
  };

  const getXRate = (m: ModelRecord, eff: ReasoningEffort = activeEffort): number | null =>
    computeEffortBurnRate(m, eff);

  const maxPriceVal = priceCeiling === '1' ? 1.05 : priceCeiling === '4' ? 4.2 : Infinity;

  const visiblePairs = useMemo(() => {
    return PROVIDER_TIER_PAIRS.filter((pair) => selectedProviders.has(pair.provider))
      .map((pair) => {
        const heavyOrig = findModelByName(models, pair.heavyModelName);
        const sweetOrig = findModelByName(models, pair.sweetSpotModelName);
        const midsOrig = pair.midTierModelNames
          .map((n) => findModelByName(models, n))
          .filter((m): m is ModelRecord => m !== null && m.blendedPricePer1M !== null);

        const ladder = [heavyOrig, ...midsOrig, sweetOrig].filter(
          (m): m is ModelRecord =>
            m !== null &&
            m.blendedPricePer1M !== null &&
            m.blendedPricePer1M <= maxPriceVal &&
            getY(m) !== null
        );

        let points = ladder;
        if (yMetric === 'eki' && points.length < 2) {
          const refOrg = heavyOrig?.organization ?? sweetOrig?.organization;
          if (refOrg) {
            const extra = models
              .filter(
                (m) =>
                  m.organization === refOrg &&
                  m.blendedPricePer1M !== null &&
                  m.blendedPricePer1M <= maxPriceVal &&
                  m.benchmarks.eki_et !== null &&
                  m.benchmarks.eki_et !== undefined
              )
              .sort((a, b) => (b.benchmarks.eki_et ?? 0) - (a.benchmarks.eki_et ?? 0))
              .slice(0, 3);
            if (extra.length > 0) points = extra;
          }
        }

        if (points.length === 0) return null;

        const byPriceDesc = [...points].sort(
          (a, b) => (b.blendedPricePer1M ?? 0) - (a.blendedPricePer1M ?? 0)
        );
        const heavy = byPriceDesc[0];
        const sweet = byPriceDesc[byPriceDesc.length - 1];
        const mids = byPriceDesc.slice(1, -1);

        const hRate = getXRate(heavy, activeEffort);
        const sRate = getXRate(sweet, activeEffort);
        const canArrow = heavy.id !== sweet.id && !!hRate && !!sRate;
        const burnRatio = canArrow && hRate && sRate ? hRate / sRate : null;
        const yDiff = canArrow ? getY(sweet)! - getY(heavy)! : null;

        return { pair, heavy, mids, sweet, canArrow, burnRatio, yDiff };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [models, selectedProviders, yMetric, maxPriceVal, activeEffort]);

  const showChinaSpotlights =
    preset === 'china' || (selectedProviders.has('deepseek') && selectedProviders.has('glm'));

  const spotlightModels = useMemo(() => {
    if (!showChinaSpotlights) return [];
    return CHINA_SPOTLIGHT_MODELS.map((item) => {
      const model = findModelByName(models, item.name);
      if (
        !model ||
        !model.blendedPricePer1M ||
        model.blendedPricePer1M > maxPriceVal ||
        getY(model) === null
      ) {
        return null;
      }
      return { ...item, model };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
  }, [models, showChinaSpotlights, yMetric, maxPriceVal]);

  const { minLogX, maxLogX, minY, maxY, xTicks, yTicks } = useMemo(() => {
    const rates: number[] = [];
    const ys: number[] = [];
    const effortsToInclude: ReasoningEffort[] = isCompareMode ? ['light', 'high'] : [activeEffort];

    for (const vp of visiblePairs) {
      const ms = isCompareMode ? [vp.heavy, vp.sweet, ...vp.mids] : [vp.heavy, ...vp.mids, vp.sweet];
      for (const m of ms) {
        for (const eff of effortsToInclude) {
          const r = getXRate(m, eff);
          if (r && r > 0) rates.push(r);
        }
        const y = getY(m);
        if (y !== null) ys.push(y);
      }
    }
    for (const s of spotlightModels) {
      for (const eff of effortsToInclude) {
        const r = getXRate(s.model, eff);
        if (r && r > 0) rates.push(r);
      }
      const y = getY(s.model);
      if (y !== null) ys.push(y);
    }

    const minR = rates.length ? Math.min(...rates) : 0.08;
    const maxR = rates.length ? Math.max(...rates) : 16;
    // Extra horizontal margin so labels beside outer points fit cleanly inside plot frame
    const xLo = Math.log10(Math.max(0.04, minR * (isCompareMode ? 0.35 : 0.5)));
    const xHi = Math.log10(Math.max(minR * 2.5, maxR * 1.65));

    const candX = isMobile
      ? [0.1, 0.5, 2, 8, 32]
      : [0.06, 0.1, 0.2, 0.5, 1, 2, 4, 8, 16, 32, 64, 128];
    const xt = candX.filter((v) => Math.log10(v) >= xLo && Math.log10(v) <= xHi);

    const rawMinY = ys.length ? Math.min(...ys) : yMetric === 'eki' ? 45 : 152;
    const rawMaxY = ys.length ? Math.max(...ys) : yMetric === 'eki' ? 80 : 176;
    const yPad = yMetric === 'eki' ? 5 : 4;
    const yLo = Math.floor((rawMinY - yPad) / 5) * 5;
    const yHi = Math.ceil((rawMaxY + yPad) / 5) * 5;
    const yStep = isMobile ? (yHi - yLo > 28 ? 10 : 5) : yHi - yLo > 32 ? 10 : 5;
    const yt: number[] = [];
    for (let v = yLo; v <= yHi; v += yStep) yt.push(v);

    return { minLogX: xLo, maxLogX: xHi, minY: yLo, maxY: yHi, xTicks: xt, yTicks: yt };
  }, [visiblePairs, spotlightModels, yMetric, isCompareMode, activeEffort, isMobile]);

  const W = isMobile ? 360 : 980;
  const H = isMobile ? 304 : 430;
  const pad = isMobile
    ? { top: 26, right: 16, bottom: 44, left: 46 }
    : { top: 28, right: 44, bottom: 54, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const xScale = (rate: number) =>
    pad.left + ((Math.log10(rate) - minLogX) / (maxLogX - minLogX || 1)) * plotW;
  const yScale = (v: number) =>
    pad.top + plotH - ((v - minY) / (maxY - minY || 1)) * plotH;

  const formatXTick = (rateVal: number): string => {
    if (xMetric === 'burn') {
      if (rateVal >= 1) return `${Number.isInteger(rateVal) ? rateVal : rateVal.toFixed(1)}×`;
      return `${rateVal.toFixed(2).replace(/0$/, '')}×`;
    }
    if (xMetric === 'turns') {
      const t = Math.max(1, Math.round(250 / rateVal));
      return `~${t}`;
    }
    return formatPriceShort(rateVal);
  };

  // Compute collision-free placed labels via the 2D bounding-box solver
  const placedLabels = useMemo(() => {
    const pts: Pt[] = [];
    const segs: Seg[] = [];
    const reqs: PlacementRequest[] = [];
    const bounds: Box = {
      x1: pad.left + 4,
      y1: pad.top + 20,
      x2: W - pad.right - 4,
      y2: pad.top + plotH - 6,
    };

    const showLabelsOnMobileFocused = isMobile;
    const activeCount = visiblePairs.length;

    if (isCompareMode) {
      for (const { pair, heavy, mids, sweet } of visiblePairs) {
        const isFocused = focusKey === pair.provider;
        const modelsToSpan = [
          { model: heavy, role: 'heavy' as const },
          { model: sweet, role: 'sweet' as const },
          ...(showMidTiers || isFocused ? mids.map((m) => ({ model: m, role: 'mid' as const })) : []),
        ].filter((item, idx, arr) => arr.findIndex((a) => a.model.id === item.model.id) === idx);

        for (const { model, role } of modelsToSpan) {
          const rL = getXRate(model, 'light');
          const rM = getXRate(model, 'medium');
          const rH = getXRate(model, 'high');
          if (!rL || !rM || !rH) continue;
          const xL = xScale(rL);
          const xM = xScale(rM);
          const xH = xScale(rH);
          const py = yScale(getY(model)!);
          pts.push({ x: xL, y: py, r: 5 }, { x: xM, y: py, r: 5.5 }, { x: xH, y: py, r: 6.5 });
          segs.push({ x1: xL, y1: py, x2: xH, y2: py });

          if (!isMobile || isFocused || role !== 'mid') {
            reqs.push({
              id: `cmp-name-${pair.provider}-${model.id}`,
              groupKey: pair.provider,
              kind: 'text',
              anchorX: xL,
              anchorY: py,
              text: model.name,
              fontSize: isMobile ? 11.5 : 12,
              fontWeight: role === 'sweet' ? 700 : 600,
              fontFamily: 'Archivo, sans-serif',
              color: pair.color,
              priority: isFocused ? 100 : role === 'sweet' ? 80 : 70,
              preferredSide: 'left',
            });
          }

          if (!isMobile && (isFocused || activeCount <= 3 || showSavingsLabels)) {
            const tL = estimateTurnsForEffort(model, 'light');
            const tH = estimateTurnsForEffort(model, 'high');
            const pillTxt = xMetric === 'turns' && tL && tH ? `~${tL}→${tH}` : `${(rH / rL).toFixed(1)}×`;
            reqs.push({
              id: `cmp-pill-${pair.provider}-${model.id}`,
              groupKey: pair.provider,
              kind: 'pill',
              anchorX: xH,
              anchorY: py,
              text: pillTxt,
              fontSize: 11,
              fontWeight: 600,
              fontFamily: 'Chivo Mono, monospace',
              color: '#111214',
              strokeColor: pair.color,
              priority: isFocused ? 90 : 40,
              preferredSide: 'right',
            });
          }
        }
      }
    } else {
      // Single effort mode (Light / Medium / High)
      for (const { pair, heavy, mids, sweet, canArrow, burnRatio } of visiblePairs) {
        const isFocused = focusKey === pair.provider;
        const showMidsHere = showMidTiers || isFocused;
        const rHeavy = getXRate(heavy, activeEffort);
        const rSweet = getXRate(sweet, activeEffort);
        if (!rHeavy || !rSweet) continue;

        const x1 = xScale(rHeavy);
        const y1 = yScale(getY(heavy)!);
        const x2 = xScale(rSweet);
        const y2 = yScale(getY(sweet)!);

        if (canArrow) {
          pts.push({ x: x1, y: y1, r: 7 });
          segs.push({ x1, y1, x2, y2 });
        }
        pts.push({ x: x2, y: y2, r: 8 });

        if (showMidsHere) {
          for (const m of mids) {
            const rMid = getXRate(m, activeEffort);
            if (!rMid) continue;
            const mxp = xScale(rMid);
            const myp = yScale(getY(m)!);
            pts.push({ x: mxp, y: myp, r: 5.5 });
            if (isFocused && !isMobile) {
              reqs.push({
                id: `mid-${pair.provider}-${m.id}`,
                groupKey: pair.provider,
                kind: 'text',
                anchorX: mxp,
                anchorY: myp,
                text: m.name,
                fontSize: 11.5,
                fontWeight: 600,
                fontFamily: 'Chivo Mono, monospace',
                color: '#3d4248',
                priority: 55,
                preferredSide: 'bottom',
              });
            }
          }
        }

        // Sweet spot name label (highest priority)
        if (!showLabelsOnMobileFocused || isFocused || activeCount <= 3) {
          reqs.push({
            id: `sweet-${pair.provider}`,
            groupKey: pair.provider,
            kind: 'text',
            anchorX: x2,
            anchorY: y2,
            text: sweet.name,
            fontSize: isMobile ? 11.5 : 12.5,
            fontWeight: 700,
            fontFamily: 'Archivo, sans-serif',
            color: pair.color,
            priority: isFocused ? 100 : 90,
            preferredSide: x2 < pad.left + plotW * 0.25 ? 'right' : 'left',
          });
        }

        // Heavy flagship name label
        if (canArrow && (isFocused || activeCount <= 5) && (!isMobile || isFocused || activeCount <= 3)) {
          reqs.push({
            id: `heavy-${pair.provider}`,
            groupKey: pair.provider,
            kind: 'text',
            anchorX: x1,
            anchorY: y1,
            text: heavy.name,
            fontSize: isMobile ? 11.5 : 12,
            fontWeight: 600,
            fontFamily: 'Archivo, sans-serif',
            color: '#111214',
            priority: isFocused ? 95 : 80,
            preferredSide: y1 < pad.top + 38 ? 'bottom' : 'top',
          });
        }

        // Compact ratio pill ONLY on focused/pinned provider OR when user enables inline badges
        if (canArrow && burnRatio && (isFocused || showSavingsLabels)) {
          const pillLabel = `${burnRatio >= 10 ? Math.round(burnRatio) : burnRatio.toFixed(1)}×`;
          reqs.push({
            id: `pill-${pair.provider}`,
            groupKey: pair.provider,
            kind: 'pill',
            anchorX: (x1 + x2) / 2,
            anchorY: (y1 + y2) / 2,
            text: pillLabel,
            fontSize: 11.5,
            fontWeight: 600,
            fontFamily: 'Chivo Mono, monospace',
            color: pair.color,
            strokeColor: pair.color,
            priority: isFocused ? 98 : 65,
            preferredSide: 'top',
          });
        }
      }

      for (const { model, color } of spotlightModels) {
        const rVal = getXRate(model, activeEffort);
        if (!rVal) continue;
        const cx = xScale(rVal);
        const cy = yScale(getY(model)!);
        pts.push({ x: cx, y: cy, r: 6 });
        reqs.push({
          id: `spot-${model.id}`,
          groupKey: model.id,
          kind: 'text',
          anchorX: cx,
          anchorY: cy,
          text: model.name,
          fontSize: 11.5,
          fontWeight: 700,
          fontFamily: 'Archivo, sans-serif',
          color,
          priority: focusKey === model.id ? 95 : 72,
          preferredSide: cx > W - pad.right - 90 ? 'left' : 'right',
        });
      }
    }

    return placeLabelsNonOverlapping(reqs, pts, segs, bounds);
  }, [
    visiblePairs,
    spotlightModels,
    isCompareMode,
    activeEffort,
    showMidTiers,
    showSavingsLabels,
    focusKey,
    xMetric,
    yMetric,
    minLogX,
    maxLogX,
    minY,
    maxY,
    isMobile,
  ]);

  const xAxisTitle =
    xMetric === 'burn'
      ? pick(
          lang,
          `Quota burn speed (${isCompareMode ? 'Light → Medium → High' : EFFORT_META[activeEffort].label}, 1× = Light $1/1M base, log)`,
          `Limiidi kulumiskiirus (${isCompareMode ? 'Light → Medium → High' : EFFORT_META[activeEffort].label}, 1× = Light $1/1M baas, log)`
        )
      : xMetric === 'turns'
        ? pick(
            lang,
            `Estimated turns / 5h window (${isCompareMode ? 'Light → High' : EFFORT_META[activeEffort].label}, ~$1 compute, log)`,
            `Hinnanguline päringute arv / 5h (${isCompareMode ? 'Light → High' : EFFORT_META[activeEffort].label}, ~$1 arvutus, log)`
          )
        : pick(
            lang,
            'Compute cost equivalent (USD / 4k base turn × 250, log)',
            'Arvutuskulu ekvivalent (USD / 4k baasturn × 250, log)'
          );

  const headline = isCompareMode
    ? pick(
        lang,
        'The same model burns quota ~6× faster on High than on Light',
        'Sama mudel põletab High-režiimis limiiti ~6× kiiremini kui Light-režiimis'
      )
    : yMetric === 'eki'
      ? pick(
          lang,
          'Some “Sweet Spot” models drop sharply in Estonian — compare on EKI Mõõdupuu',
          'Eesti keeles kukub osa „Sweet Spot“ mudeleid järsult — võrdle EKI mõõdupuu järgi'
        )
      : effortMode === 'high'
        ? pick(
            lang,
            'High reasoning multiplies output-token burn — save it for the hardest 20%',
            'High-mõtlemisaste mitmekordistab väljundtokenite kulu — hoia seda vaid 20% jaoks'
          )
        : effortMode === 'medium'
          ? pick(
              lang,
              'Medium effort raises quota burn ~2.4× — step down to Light for routine work',
              'Medium-aste suurendab kulu ~2.4× — rutiinseks tööks lülita alla Light peale'
            )
          : pick(
              lang,
              'Flagships burn quota 2.7× to 57× faster than the same plan’s Sweet Spot',
              'Tippmudelid põletavad limiiti 2.7× kuni 57× kiiremini kui sama paketi „Sweet Spot“'
            );

  const handleTogglePin = (key: string) => {
    setPinnedProvider((prev) => (prev === key ? null : key));
  };

  return (
    <section className="editorial-section" id="burn-chart" aria-labelledby="burn-heading">
      <div className="section-head-row">
        <span className="gate-code-tag">02</span>
        <h2 id="burn-heading" className="h2-title">
          {headline}
        </h2>
      </div>
      <p className="section-subtitle">
        {isCompareMode
          ? pick(
              lang,
              'Horizontal spans trace each model across Light → Medium → High reasoning: hidden thinking tokens count as output tokens at every major lab.',
              'Horisontaalsed ribad näitavad iga mudeli liikumist Light → Medium → High vahel: peidetud mõtlemistokenid arvestatakse väljundtokenitena.'
            )
          : pick(
              lang,
              'Click any provider card below (or any arrow) to isolate its ladder, mid-tiers, and exact savings without overlapping text.',
              'Klõpsa allolevat pakkuja kaarti (või noolt), et eraldada ühe pakkuja redel, vahetasemed ja täpne limiidisääst puhtal vaatel.'
            )}
      </p>

      {/* Simplified primary controls bar (3 core controls + More options disclosure) */}
      <div
        className="controls-bar burn-controls-primary"
        role="region"
        aria-label={pick(lang, 'Chart filters', 'Graafiku põhifiltrid')}
      >
        <div className="control-group">
          <span className="control-label">{pick(lang, 'Effort', 'Mõtlemisaste')}</span>
          <div className="segmented" role="group" aria-label={pick(lang, 'Reasoning effort', 'Mõtlemisaste')}>
            {(
              [
                ['light', 'Light'],
                ['medium', 'Medium'],
                ['high', 'High'],
                ['compare', pick(lang, 'Compare L/M/H', 'Võrdle L/M/H')],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${effortMode === k ? 'active' : ''}`}
                aria-pressed={effortMode === k}
                onClick={() => setEffortMode(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'View', 'Vaade')}</span>
          <div className="segmented" role="group" aria-label={pick(lang, 'Provider preset', 'Pakkujate vaade')}>
            {(
              [
                ['top3', 'Top 3 ($20)'],
                ['china', pick(lang, 'China', 'Hiina')],
                ['budget', pick(lang, 'Value ≤ $4', 'Sääst ≤ $4')],
                ['all', pick(lang, 'All (8)', 'Kõik (8)')],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${preset === k ? 'active' : ''}`}
                aria-pressed={preset === k}
                onClick={() => applyPreset(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Y-Axis', 'Y-telg')}</span>
          <div className="segmented" role="group" aria-label={pick(lang, 'Vertical metric', 'Y-telje mõõdik')}>
            <button
              type="button"
              className={`seg-btn ${yMetric === 'eci' ? 'active' : ''}`}
              aria-pressed={yMetric === 'eci'}
              onClick={() => setYMetric('eci')}
            >
              {pick(lang, 'Global ECI', 'Üldine ECI')}
            </button>
            <button
              type="button"
              className={`seg-btn ${yMetric === 'eki' ? 'active' : ''}`}
              aria-pressed={yMetric === 'eki'}
              onClick={() => setYMetric('eki')}
            >
              EKI (%)
            </button>
          </div>
        </div>

        <div className="control-group" style={{ marginLeft: 'auto' }}>
          <button
            type="button"
            className="btn btn-sm"
            aria-expanded={showMoreOptions}
            aria-controls="burn-more-controls"
            onClick={() => setShowMoreOptions((prev) => !prev)}
          >
            {pick(
              lang,
              `More options${secondaryActiveCount > 0 ? ` (${secondaryActiveCount})` : ''} ${showMoreOptions ? '▴' : '▾'}`,
              `Lisavalikud${secondaryActiveCount > 0 ? ` (${secondaryActiveCount})` : ''} ${showMoreOptions ? '▴' : '▾'}`
            )}
          </button>
          {anyFilterModified && (
            <button type="button" className="btn btn-sm btn-primary" onClick={resetControls}>
              {pick(lang, 'Reset', 'Lähtesta')}
            </button>
          )}
        </div>
      </div>

      {/* Collapsible secondary options */}
      {showMoreOptions && (
        <div id="burn-more-controls" className="burn-controls-drawer">
          <div className="burn-drawer-row">
            <div className="control-group">
              <span className="control-label">{pick(lang, 'X-Axis', 'X-telg')}</span>
              <div className="segmented">
                <button
                  type="button"
                  className={`seg-btn ${xMetric === 'burn' ? 'active' : ''}`}
                  aria-pressed={xMetric === 'burn'}
                  onClick={() => setXMetric('burn')}
                >
                  {pick(lang, 'Burn (×)', 'Kulukiirus (×)')}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${xMetric === 'turns' ? 'active' : ''}`}
                  aria-pressed={xMetric === 'turns'}
                  onClick={() => setXMetric('turns')}
                >
                  {pick(lang, 'Turns / 5h', 'Päringuid / 5h')}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${xMetric === 'price' ? 'active' : ''}`}
                  aria-pressed={xMetric === 'price'}
                  onClick={() => setXMetric('price')}
                >
                  API $/1M
                </button>
              </div>
            </div>

            <div className="control-group">
              <span className="control-label">{pick(lang, 'Price cap', 'Hinnalagi')}</span>
              <div className="segmented">
                {(
                  [
                    ['all', pick(lang, 'All', 'Kõik')],
                    ['4', '≤ $4'],
                    ['1', '≤ $1'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={`seg-btn ${priceCeiling === k ? 'active' : ''}`}
                    aria-pressed={priceCeiling === k}
                    onClick={() => setPriceCeiling(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <label className="toggle-chip">
              <input
                type="checkbox"
                checked={showMidTiers}
                onChange={(e) => setShowMidTiers(e.target.checked)}
              />
              <span>{pick(lang, 'Show all mid-tiers', 'Näita vahetasemeid')}</span>
            </label>

            <label className="toggle-chip">
              <input
                type="checkbox"
                checked={showSavingsLabels}
                onChange={(e) => setShowSavingsLabels(e.target.checked)}
              />
              <span>{pick(lang, 'Show inline badges', 'Näita säästumärke nooltel')}</span>
            </label>
          </div>

          <div
            className="provider-chip-row"
            role="group"
            aria-label={pick(lang, 'Toggle providers', 'Lülita pakkujaid sisse ja välja')}
            style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}
          >
            <span className="control-label">{pick(lang, 'Providers:', 'Pakkujad:')}</span>
            {PROVIDER_TIER_PAIRS.map((pair) => {
              const isOn = selectedProviders.has(pair.provider);
              return (
                <button
                  key={pair.provider}
                  type="button"
                  aria-pressed={isOn}
                  className={`provider-chip ${isOn ? 'active' : ''}`}
                  onClick={() => toggleProvider(pair.provider)}
                >
                  <span
                    className="provider-chip-dot"
                    style={{ backgroundColor: isOn ? pair.color : '#8f969e' }}
                  />
                  <span>{SHORT_LABEL[pair.provider] ?? pair.label}</span>
                  {isChinaProvider(pair.provider) && (
                    <span className="mono" style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                      CN
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="figure-plate">
        {/* Clean clickable Provider Savings Strip — eliminates cramped sentences on arrows */}
        {visiblePairs.length > 0 && (
          <div
            className="burn-provider-strip"
            role="group"
            aria-label={pick(lang, 'Focus provider savings summary', 'Pakkuja limiidisäästu kokkuvõte')}
          >
            {visiblePairs.map(({ pair, heavy, canArrow, burnRatio, yDiff }) => {
              const isPinned = pinnedProvider === pair.provider;
              const isDimmed = focusKey !== null && focusKey !== pair.provider;
              const rL = getXRate(heavy, 'light');
              const rH = getXRate(heavy, 'high');
              const compareRatio = rL && rH ? rH / rL : null;

              return (
                <button
                  key={pair.provider}
                  type="button"
                  className={`burn-provider-pill ${isPinned ? 'active' : ''} ${isDimmed ? 'dimmed' : ''}`}
                  aria-pressed={isPinned}
                  onMouseEnter={() => setHoveredProvider(pair.provider)}
                  onMouseLeave={() => setHoveredProvider(null)}
                  onClick={() => handleTogglePin(pair.provider)}
                >
                  <span
                    className="burn-provider-swatch"
                    style={{ backgroundColor: pair.color }}
                    aria-hidden="true"
                  />
                  <span className="burn-provider-name">
                    {SHORT_LABEL[pair.provider] ?? pair.label}
                  </span>
                  <span className="burn-provider-stat mono">
                    {isCompareMode && compareRatio ? (
                      <>L→H {compareRatio.toFixed(1)}×</>
                    ) : canArrow && burnRatio && yDiff !== null ? (
                      <>
                        {burnRatio >= 10 ? Math.round(burnRatio) : burnRatio.toFixed(1)}×{' '}
                        {xMetric === 'price'
                          ? pick(lang, 'cheaper', 'odavam')
                          : pick(lang, 'slower', 'aeglasem')}{' '}
                        · {yDiff >= 0 ? `+${yDiff.toFixed(1)}` : yDiff.toFixed(1)}
                        {yMetric === 'eki' ? '%' : ''}
                      </>
                    ) : (
                      pick(lang, '1 model', '1 mudel')
                    )}
                  </span>
                  {isPinned && (
                    <span className="burn-pill-clear" aria-hidden="true">×</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="legend-strip">
          {isCompareMode ? (
            <>
              <span className="legend-item">
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4" fill="#0057b8" />
                </svg>
                {pick(lang, 'Light (+0 thinking)', 'Light (+0 mõtlemist)')}
              </span>
              <span className="legend-item">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <circle cx="7" cy="7" r="4.5" fill="#7aaee8" stroke="#111214" strokeWidth="1" />
                </svg>
                {pick(lang, 'Medium (+2.5k output)', 'Medium (+2.5k väljundit)')}
              </span>
              <span className="legend-item">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <circle cx="7" cy="7" r="5" fill="#ffffff" stroke="#111214" strokeWidth="2.2" />
                </svg>
                {pick(lang, 'High (+9k output)', 'High (+9k väljundit)')}
              </span>
            </>
          ) : (
            <>
              <span className="legend-item">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <circle cx="7" cy="7" r="4.5" fill="#ffffff" stroke="#111214" strokeWidth="1.8" />
                </svg>
                {pick(lang, 'Heavy flagship (20% tasks)', 'Raske tippmudel (20% jaoks)')}
              </span>
              {(showMidTiers || focusKey !== null) && (
                <span className="legend-item">
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <circle cx="6" cy="6" r="3.5" fill="#3d4248" stroke="#ffffff" strokeWidth="1" />
                  </svg>
                  {pick(lang, 'Mid-tier', 'Vahetase')}
                </span>
              )}
              <span className="legend-item">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path
                    d="M7 1.2 L12.8 7 L7 12.8 L1.2 7 Z"
                    fill="#0057b8"
                    stroke="#111214"
                    strokeWidth="1"
                  />
                </svg>
                {pick(lang, '“Sweet Spot” (80% daily)', '„Sweet Spot“ (80% igapäev)')}
              </span>
            </>
          )}
          <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-secondary)' }}>
            {pinnedProvider
              ? pick(lang, 'Click card or press Esc to show all.', 'Klõpsa kaarti või Esc kõigi näitamiseks.')
              : pick(
                  lang,
                  'Hover or click to inspect all 3 effort levels.',
                  'Liigu üle või klõpsa, et näha kõiki 3 mõtlemisastet.'
                )}
          </span>
        </div>

        <div className="chart-wrapper">
          <svg
            className="pareto-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="group"
            aria-label={pick(
              lang,
              'Quota burn and reasoning effort comparison chart',
              'Filtreeritav limiidikulu ja mõtlemisastme võrdlusgraafik'
            )}
            onMouseLeave={() => {
              setHovered(null);
              setHoveredProvider(null);
            }}
          >
            <defs>
              {PROVIDER_TIER_PAIRS.map((p) => (
                <marker
                  key={p.provider}
                  id={`arrow-${p.provider}`}
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto"
                >
                  <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill={p.color} />
                </marker>
              ))}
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
                    strokeWidth={1.1}
                  />
                  <text
                    x={pad.left - 8}
                    y={py + 4}
                    textAnchor="end"
                    fontFamily="Chivo Mono, monospace"
                    fontSize={isMobile ? 11.5 : 12.5}
                    fontWeight={600}
                    fill="#111214"
                  >
                    {yMetric === 'eki' ? `${y}%` : y}
                  </text>
                </g>
              );
            })}

            {xTicks.map((v) => {
              const px = xScale(v);
              return (
                <g key={v}>
                  <line
                    x1={px}
                    y1={pad.top}
                    x2={px}
                    y2={pad.top + plotH}
                    stroke="#f1f3f5"
                    strokeWidth={1}
                  />
                  <line
                    x1={px}
                    y1={pad.top + plotH}
                    x2={px}
                    y2={pad.top + plotH + 5}
                    stroke="#111214"
                    strokeWidth={1.4}
                  />
                  <text
                    x={px}
                    y={pad.top + plotH + (isMobile ? 18 : 21)}
                    textAnchor="middle"
                    fontFamily="Chivo Mono, monospace"
                    fontSize={isMobile ? 11.5 : 12.5}
                    fontWeight={600}
                    fill="#111214"
                  >
                    {formatXTick(v)}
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
              strokeWidth={2}
            />

            {!isMobile && (
              <text
                x={pad.left + 8}
                y={pad.top + 14}
                fontFamily="Archivo, sans-serif"
                fontWeight={700}
                fontSize={13}
                fill="#3d4248"
              >
                ↖ {pick(lang, 'Lasts longer & higher score', 'Pikem limiit & kõrgem võimekus')}
              </text>
            )}

            {/* 1. Draw lines / arrows first */}
            {isCompareMode &&
              visiblePairs.map(({ pair, heavy, mids, sweet }) => {
                const isDimmed = focusKey !== null && focusKey !== pair.provider;
                const isFocused = focusKey === pair.provider;
                const modelsToSpan = [
                  { model: heavy, role: 'heavy' as const },
                  { model: sweet, role: 'sweet' as const },
                  ...(showMidTiers || isFocused
                    ? mids.map((m) => ({ model: m, role: 'mid' as const }))
                    : []),
                ].filter((item, idx, arr) => arr.findIndex((a) => a.model.id === item.model.id) === idx);

                return (
                  <g
                    key={`span-line-${pair.provider}`}
                    style={{ opacity: isDimmed ? 0.14 : 1, transition: 'opacity 0.15s ease' }}
                  >
                    {modelsToSpan.map(({ model, role }) => {
                      const rL = getXRate(model, 'light');
                      const rM = getXRate(model, 'medium');
                      const rH = getXRate(model, 'high');
                      if (!rL || !rM || !rH) return null;
                      const xL = xScale(rL);
                      const xM = xScale(rM);
                      const xH = xScale(rH);
                      const py = yScale(getY(model)!);
                      const onEnter = (e: React.MouseEvent<SVGElement>) => {
                        setHoveredProvider(pair.provider);
                        setHovered({ model, providerLabel: pair.label, role, x: e.clientX, y: e.clientY });
                      };
                      const onLeave = () => {
                        setHovered(null);
                        setHoveredProvider(null);
                      };

                      return (
                        <g key={`${pair.provider}-${model.id}`}>
                          <line
                            x1={xL}
                            y1={py}
                            x2={xH}
                            y2={py}
                            stroke={pair.color}
                            strokeWidth={isFocused ? 3.2 : role === 'heavy' ? 2.4 : 2.6}
                            strokeOpacity={0.78}
                          />
                          <circle
                            cx={xL}
                            cy={py}
                            r={4.5}
                            fill={pair.color}
                            className="chart-point"
                            tabIndex={0}
                            role="button"
                            aria-label={`${model.name} Light`}
                            onMouseEnter={onEnter}
                            onMouseMove={onEnter}
                            onMouseLeave={onLeave}
                            onClick={() => handleTogglePin(pair.provider)}
                          />
                          <circle
                            cx={xM}
                            cy={py}
                            r={5}
                            fill="#ffffff"
                            stroke={pair.color}
                            strokeWidth={2}
                            className="chart-point"
                            onMouseEnter={onEnter}
                            onMouseMove={onEnter}
                            onMouseLeave={onLeave}
                            onClick={() => handleTogglePin(pair.provider)}
                          />
                          <circle
                            cx={xH}
                            cy={py}
                            r={5.8}
                            fill="#ffffff"
                            stroke="#111214"
                            strokeWidth={2.2}
                            className="chart-point"
                            onMouseEnter={onEnter}
                            onMouseMove={onEnter}
                            onMouseLeave={onLeave}
                            onClick={() => handleTogglePin(pair.provider)}
                          />
                        </g>
                      );
                    })}
                  </g>
                );
              })}

            {!isCompareMode &&
              visiblePairs.map(({ pair, heavy, mids, sweet, canArrow }) => {
                const isDimmed = focusKey !== null && focusKey !== pair.provider;
                const isFocused = focusKey === pair.provider;
                const showMidsHere = showMidTiers || isFocused;
                const rHeavy = getXRate(heavy, activeEffort);
                const rSweet = getXRate(sweet, activeEffort);
                if (!rHeavy || !rSweet) return null;

                const x1 = xScale(rHeavy);
                const y1 = yScale(getY(heavy)!);
                const x2 = xScale(rSweet);
                const y2 = yScale(getY(sweet)!);
                const dx = x2 - x1;
                const dy = y2 - y1;
                const dist = Math.hypot(dx, dy) || 1;
                const sx = x1 + (dx / dist) * 10;
                const sy = y1 + (dy / dist) * 10;
                const ex = x2 - (dx / dist) * 12;
                const ey = y2 - (dy / dist) * 12;

                return (
                  <g
                    key={`pair-geom-${pair.provider}`}
                    style={{ opacity: isDimmed ? 0.14 : 1, transition: 'opacity 0.15s ease' }}
                  >
                    {canArrow && (
                      <line
                        x1={sx}
                        y1={sy}
                        x2={ex}
                        y2={ey}
                        stroke={pair.color}
                        strokeWidth={isFocused ? 3.2 : 2.3}
                        markerEnd={`url(#arrow-${pair.provider})`}
                        style={{ cursor: 'pointer' }}
                        onMouseEnter={() => setHoveredProvider(pair.provider)}
                        onMouseLeave={() => setHoveredProvider(null)}
                        onClick={() => handleTogglePin(pair.provider)}
                      />
                    )}

                    {showMidsHere &&
                      mids.map((m) => {
                        const rMid = getXRate(m, activeEffort);
                        if (!rMid) return null;
                        const mxp = xScale(rMid);
                        const myp = yScale(getY(m)!);
                        return (
                          <circle
                            key={m.id}
                            cx={mxp}
                            cy={myp}
                            r={4.8}
                            fill={pair.color}
                            stroke="#ffffff"
                            strokeWidth={1.4}
                            className="chart-point"
                            tabIndex={0}
                            role="button"
                            aria-label={`${m.name} (${pair.label})`}
                            onMouseEnter={(e) => {
                              setHoveredProvider(pair.provider);
                              setHovered({ model: m, providerLabel: pair.label, role: 'mid', x: e.clientX, y: e.clientY });
                            }}
                            onMouseMove={(e) =>
                              setHovered({ model: m, providerLabel: pair.label, role: 'mid', x: e.clientX, y: e.clientY })
                            }
                            onMouseLeave={() => {
                              setHovered(null);
                              setHoveredProvider(null);
                            }}
                            onClick={() => handleTogglePin(pair.provider)}
                          />
                        );
                      })}

                    {canArrow && (
                      <circle
                        cx={x1}
                        cy={y1}
                        r={6.5}
                        fill="#ffffff"
                        stroke={pair.color}
                        strokeWidth={2.5}
                        className="chart-point"
                        tabIndex={0}
                        role="button"
                        aria-label={`${heavy.name} (${pair.label})`}
                        onMouseEnter={(e) => {
                          setHoveredProvider(pair.provider);
                          setHovered({ model: heavy, providerLabel: pair.label, role: 'heavy', x: e.clientX, y: e.clientY });
                        }}
                        onMouseMove={(e) =>
                          setHovered({ model: heavy, providerLabel: pair.label, role: 'heavy', x: e.clientX, y: e.clientY })
                        }
                        onMouseLeave={() => {
                          setHovered(null);
                          setHoveredProvider(null);
                        }}
                        onClick={() => handleTogglePin(pair.provider)}
                      />
                    )}

                    <path
                      d={`M ${x2} ${y2 - 7.5} L ${x2 + 7.5} ${y2} L ${x2} ${y2 + 7.5} L ${x2 - 7.5} ${y2} Z`}
                      fill={pair.color}
                      stroke="#111214"
                      strokeWidth={1.3}
                      className="chart-point"
                      tabIndex={0}
                      role="button"
                      aria-label={`${sweet.name} (${pair.label})`}
                      onMouseEnter={(e) => {
                        setHoveredProvider(pair.provider);
                        setHovered({ model: sweet, providerLabel: pair.label, role: 'sweet', x: e.clientX, y: e.clientY });
                      }}
                      onMouseMove={(e) =>
                        setHovered({ model: sweet, providerLabel: pair.label, role: 'sweet', x: e.clientX, y: e.clientY })
                      }
                      onMouseLeave={() => {
                        setHovered(null);
                        setHoveredProvider(null);
                      }}
                      onClick={() => handleTogglePin(pair.provider)}
                    />
                  </g>
                );
              })}

            {!isCompareMode &&
              spotlightModels.map(({ model, org, color }) => {
                const rVal = getXRate(model, activeEffort);
                if (!rVal) return null;
                const isDimmed = focusKey !== null && focusKey !== model.id;
                const cx = xScale(rVal);
                const cy = yScale(getY(model)!);
                return (
                  <rect
                    key={model.id}
                    x={cx - 5.5}
                    y={cy - 5.5}
                    width={11}
                    height={11}
                    fill={color}
                    stroke="#111214"
                    strokeWidth={1.2}
                    className="chart-point"
                    style={{ opacity: isDimmed ? 0.14 : 1, transition: 'opacity 0.15s ease' }}
                    onMouseEnter={(e) => {
                      setHoveredProvider(model.id);
                      setHovered({
                        model,
                        providerLabel: `${org} (${pick(lang, 'China', 'Hiina')})`,
                        role: 'mid',
                        x: e.clientX,
                        y: e.clientY,
                      });
                    }}
                    onMouseMove={(e) =>
                      setHovered({
                        model,
                        providerLabel: `${org} (${pick(lang, 'China', 'Hiina')})`,
                        role: 'mid',
                        x: e.clientX,
                        y: e.clientY,
                      })
                    }
                    onMouseLeave={() => {
                      setHovered(null);
                      setHoveredProvider(null);
                    }}
                    onClick={() => handleTogglePin(model.id)}
                  />
                );
              })}

            {/* 2. Render collision-free placed labels & pill badges on top */}
            {placedLabels.map((lbl) => {
              const isDimmed = focusKey !== null && focusKey !== lbl.groupKey;
              const edgeX = Math.max(lbl.box.x1, Math.min(lbl.anchorX, lbl.box.x2));
              const edgeY = Math.max(lbl.box.y1, Math.min(lbl.anchorY, lbl.box.y2));

              return (
                <g
                  key={lbl.id}
                  pointerEvents="none"
                  style={{ opacity: isDimmed ? 0.12 : 1, transition: 'opacity 0.15s ease' }}
                >
                  {lbl.needsLeader && (
                    <line
                      x1={lbl.anchorX}
                      y1={lbl.anchorY}
                      x2={edgeX}
                      y2={edgeY}
                      stroke="#8f969e"
                      strokeWidth={1}
                    />
                  )}
                  {lbl.kind === 'pill' ? (
                    <>
                      <rect
                        x={lbl.box.x1}
                        y={lbl.box.y1}
                        width={lbl.box.x2 - lbl.box.x1}
                        height={lbl.box.y2 - lbl.box.y1}
                        fill="#ffffff"
                        stroke={lbl.strokeColor ?? '#111214'}
                        strokeWidth={1.5}
                      />
                      <text
                        x={lbl.textX}
                        y={lbl.textY}
                        textAnchor="middle"
                        fontFamily={lbl.fontFamily}
                        fontSize={lbl.fontSize}
                        fontWeight={lbl.fontWeight}
                        fill={lbl.color}
                      >
                        {lbl.text}
                      </text>
                    </>
                  ) : (
                    <text
                      x={lbl.textX}
                      y={lbl.textY}
                      textAnchor={lbl.anchor}
                      fontFamily={lbl.fontFamily}
                      fontSize={lbl.fontSize}
                      fontWeight={lbl.fontWeight}
                      fill={lbl.color}
                      stroke="#ffffff"
                      strokeWidth={3.8}
                      paintOrder="stroke"
                    >
                      {lbl.text}
                    </text>
                  )}
                </g>
              );
            })}

            {visiblePairs.length === 0 && spotlightModels.length === 0 && (
              <text
                x={W / 2}
                y={H / 2}
                textAnchor="middle"
                fontFamily="Archivo, sans-serif"
                fontSize={13.5}
                fill="#3d4248"
              >
                {pick(
                  lang,
                  'No models match these filters — raise the price cap or select another provider.',
                  'Ükski mudel ei vasta praegustele filtritele — tõsta hinnalage või vali teine pakkuja.'
                )}
              </text>
            )}

            <text
              x={pad.left + plotW / 2}
              y={H - (isMobile ? 8 : 12)}
              textAnchor="middle"
              fontFamily="Archivo, sans-serif"
              fontSize={isMobile ? 11.5 : 13}
              fontWeight={700}
              fill="#111214"
            >
              {isMobile
                ? xMetric === 'turns'
                  ? pick(lang, 'Turns / 5h (log)', 'Päringuid / 5h (log)')
                  : pick(lang, 'Burn speed (×, log)', 'Kulukiirus (×, log)')
                : xAxisTitle}
            </text>
            <text
              transform={`translate(${isMobile ? 13 : 18} ${pad.top + plotH / 2}) rotate(-90)`}
              textAnchor="middle"
              fontFamily="Archivo, sans-serif"
              fontSize={isMobile ? 11.5 : 13}
              fontWeight={700}
              fill="#111214"
            >
              {yMetric === 'eki'
                ? pick(lang, 'EKI Estonian (%)', 'EKI eesti keel (%)')
                : isMobile
                  ? pick(lang, 'ECI Score', 'ECI skoor')
                  : 'Epoch Capabilities Index (ECI)'}
            </text>
          </svg>
        </div>

        <div className="chart-footnote">
          <span>
            {pick(lang, 'Thinking tokens billed as output:', 'Mõtlemistokenid loetakse väljundiks:')}{' '}
            <strong>Light +0</strong> · <strong>Medium +2.5k</strong> · <strong>High +9k</strong>{' '}
            {pick(
              lang,
              '(3k input + 1k visible output). Y-axis shows official ECI/EKI score.',
              '(3k sisend + 1k nähtav väljund). Y-telg jääb ametlikuks ECI/EKI skooriks.'
            )}
          </span>
          <span>
            {pick(lang, 'Showing', 'Näidatakse')} <strong>{visiblePairs.length}</strong>{' '}
            {pick(lang, 'providers', 'pakkujat')} ·{' '}
            {pick(
              lang,
              'Video model Muse Video 2 ($0.08/sec) is in Matrix 03.',
              'Videomudel Muse Video 2 ($0.08/sek) on maatriksis 03.'
            )}
          </span>
        </div>
      </div>

      {hovered && (
        <div
          className="floating-tooltip"
          style={{
            left: hovered.x > window.innerWidth - 335 ? Math.max(12, hovered.x - 318) : Math.max(12, hovered.x + 16),
            top: Math.max(12, Math.min(window.innerHeight - 310, hovered.y - 16)),
          }}
        >
          <div className="tt-head">
            <div>
              <div className="tt-name">{hovered.model.name}</div>
              <div className="tt-org">{hovered.providerLabel}</div>
            </div>
            <span
              className={`badge ${
                hovered.role === 'sweet'
                  ? 'badge-open'
                  : hovered.role === 'mid'
                    ? 'badge-amber'
                    : 'badge-closed'
              }`}
            >
              {hovered.role === 'sweet'
                ? pick(lang, '80% daily', '80% igapäev')
                : hovered.role === 'mid'
                  ? pick(lang, 'Mid-tier', 'Vahetase')
                  : pick(lang, '20% peak', '20% tipp')}
            </span>
          </div>
          <div className="tt-grid">
            <span className="tt-key">{pick(lang, 'ECI Score', 'ECI skoor')}</span>
            <span className="tt-val">{hovered.model.eci.toFixed(1)}</span>
            {hovered.model.benchmarks.eki_et !== null &&
              hovered.model.benchmarks.eki_et !== undefined && (
                <>
                  <span className="tt-key">{pick(lang, 'EKI Estonian', 'EKI eesti keel')}</span>
                  <span className="tt-val">{hovered.model.benchmarks.eki_et.toFixed(1)}%</span>
                </>
              )}
            <span className="tt-key">{pick(lang, 'API blended (3:1)', 'API segahind (3:1)')}</span>
            <span className="tt-val">{formatPrice(hovered.model.blendedPricePer1M)} / 1M</span>
            <span className="tt-key">{pick(lang, 'Light (+0 think)', 'Light (+0 mõtl.)')}</span>
            <span className="tt-val">
              {formatBurnSpeed(computeEffortBurnRate(hovered.model, 'light'))} · ~
              {estimateTurnsForEffort(hovered.model, 'light') ?? '—'}/5h
            </span>
            <span className="tt-key">Medium (+2.5k)</span>
            <span className="tt-val">
              {formatBurnSpeed(computeEffortBurnRate(hovered.model, 'medium'))} · ~
              {estimateTurnsForEffort(hovered.model, 'medium') ?? '—'}/5h
            </span>
            <span className="tt-key">{pick(lang, 'High (+9k think)', 'High (+9k mõtl.)')}</span>
            <span className="tt-val" style={{ color: '#f5c400' }}>
              {formatBurnSpeed(computeEffortBurnRate(hovered.model, 'high'))} · ~
              {estimateTurnsForEffort(hovered.model, 'high') ?? '—'}/5h
            </span>
          </div>
          <div className="tt-hint">
            {pick(lang, 'Tier:', 'Režiim:')}{' '}
            {localizeBurnTier(burnTierLabel(computeEffortBurnRate(hovered.model, activeEffort)).text, lang)}{' '}
            · {pick(lang, 'Click to pin', 'Klõpsa kinnitamiseks')}
          </div>
        </div>
      )}
    </section>
  );
};
