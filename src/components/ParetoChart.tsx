import React, { useMemo, useState } from 'react';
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
  type LabelCandidate,
} from '../utils/analytics';
import { type Lang, pick } from '../i18n/lang';
import { formatContext, formatDateShort, formatPrice, formatPriceShort } from '../utils/format';

interface ParetoChartProps {
  lang: Lang;
  models: ModelRecord[];
  latestReleaseDate: string | null;
  selectedModelId: string | null;
  onSelectModel: (id: string) => void;
  blocFilter: 'all' | Exclude<RegionBloc, 'Unattributed'>;
  onBlocFilterChange: (bloc: 'all' | Exclude<RegionBloc, 'Unattributed'>) => void;
  storyHeadline: string;
  storySubheadline: string;
}

const LAB_COLORS: Record<string, string> = {
  OpenAI: '#1d4e89',
  Anthropic: '#b57c14',
  'Google DeepMind': '#2e6b8a',
  DeepSeek: '#c84b31',
  'Mistral AI': '#8c4f1d',
  Meta: '#3b6ea5',
  'Meta AI': '#3b6ea5',
  Moonshot: '#9c3d29',
  Tencent: '#4a6b53',
  'Z.ai (Zhipu AI)': '#7d2f3a',
  Alibaba: '#a85a1c',
};

function getBlocColor(m: ModelRecord): string {
  const b = getRegionBloc(m);
  if (b === 'Unattributed') return '#9b9488';
  return BLOC_COLORS[b] ?? '#736d63';
}

function getLabColor(org: string): string {
  if (LAB_COLORS[org]) return LAB_COLORS[org];
  const lower = org.toLowerCase();
  if (lower.includes('openai')) return '#1d4e89';
  if (lower.includes('anthropic')) return '#b57c14';
  if (lower.includes('google')) return '#2e6b8a';
  if (lower.includes('deepseek')) return '#c84b31';
  if (lower.includes('mistral')) return '#8c4f1d';
  if (lower.includes('meta')) return '#3b6ea5';
  if (lower.includes('qwen') || lower.includes('alibaba')) return '#a85a1c';
  return '#736d63';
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
  blocFilter,
  onBlocFilterChange,
  storyHeadline,
  storySubheadline,
}) => {
  const [weightFilter, setWeightFilter] = useState<'all' | WeightType>('all');
  const [eraFilter, setEraFilter] = useState<EraFilter>('all');
  const [priceMetric, setPriceMetric] = useState<PriceMetric>('blended');
  const [highlightMode, setHighlightMode] = useState<HighlightMode>('pareto');
  const [density, setDensity] = useState<'all' | 'top60' | 'pareto'>('top60');
  const [yAxisMetric, setYAxisMetric] = useState<'eci' | 'eki'>('eci');
  const [labFilter, setLabFilter] = useState<string>('all');
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [scaleByContext, setScaleByContext] = useState(false);
  const [hovered, setHovered] = useState<{ model: ModelRecord; x: number; y: number } | null>(
    null
  );

  const getYVal = (m: ModelRecord): number | null => {
    if (yAxisMetric === 'eki') {
      const v = m.benchmarks.eki_et;
      return v === null || v === undefined ? null : v;
    }
    return m.eci;
  };

  const topLabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of models) {
      if (getModelPrice(m, priceMetric) === null) continue;
      counts.set(m.organization, (counts.get(m.organization) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([name]) => name);
  }, [models, priceMetric]);

  const baseFilteredModels = useMemo(() => {
    const refMs = latestReleaseDate
      ? new Date(`${latestReleaseDate}T00:00:00Z`).getTime()
      : Date.now();
    const sixMonthsMs = refMs - 183 * 24 * 60 * 60 * 1000;

    let list = models.filter((m) => {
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

    if (density === 'top60') {
      list = [...list].sort((a, b) => (getYVal(b) ?? 0) - (getYVal(a) ?? 0)).slice(0, 60);
    }
    return list;
  }, [models, priceMetric, weightFilter, blocFilter, labFilter, eraFilter, latestReleaseDate, yAxisMetric, density]);

  const frontier = useMemo(() => {
    const priced = [...baseFilteredModels].sort((a, b) => {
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
  }, [baseFilteredModels, priceMetric, yAxisMetric]);

  const frontierIds = useMemo(() => new Set(frontier.map((m) => m.id)), [frontier]);

  const filteredModels = useMemo(() => {
    if (density === 'pareto') return frontier;
    return baseFilteredModels;
  }, [density, frontier, baseFilteredModels]);

  const W = 980;
  const H = 468;
  const pad = { top: 28, right: 44, bottom: 56, left: 60 };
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

    const candidateXTicks = [0.02, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 25, 50, 100];
    const xt = candidateXTicks.filter(
      (v) => Math.log10(v) >= xLo - 0.05 && Math.log10(v) <= xHi + 0.05
    );
    const yt: number[] = [];
    const step = yHi - yLo > 45 ? 10 : 5;
    for (let y = yLo; y <= yHi; y += step) yt.push(y);

    return {
      minLogX: xLo,
      maxLogX: xHi,
      minY: yLo,
      maxY: yHi,
      xTicks: xt,
      yTicks: yt,
    };
  }, [filteredModels, priceMetric, yAxisMetric]);

  const xScale = (price: number) =>
    pad.left + ((Math.log10(price) - minLogX) / (maxLogX - minLogX || 1)) * plotW;

  const yScale = (eci: number) =>
    pad.top + plotH - ((eci - minY) / (maxY - minY || 1)) * plotH;

  const pointRadius = (m: ModelRecord, isFrontier: boolean, isSelected: boolean): number => {
    let base = isFrontier ? 6.5 : 4.5;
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
  }, [frontier, priceMetric, minLogX, maxLogX, minY, maxY, yAxisMetric]);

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
  }, [frontier, priceMetric, minLogX, maxLogX, minY, maxY, yAxisMetric]);

  const calloutLabels = useMemo(() => {
    if (!showLabels || frontier.length === 0) return [];
    const chosen: ModelRecord[] = [];
    const pick = (m: ModelRecord | undefined) => {
      if (m && !chosen.some((c) => c.id === m.id)) chosen.push(m);
    };

    const sortedByY = [...frontier].sort((a, b) => (getYVal(b) ?? 0) - (getYVal(a) ?? 0));
    pick(sortedByY[0]);

    const bestOpen = [...frontier]
      .filter((m) => m.weightType === 'open' && (getModelPrice(m, priceMetric) ?? Infinity) <= 1.5)
      .sort((a, b) => (getYVal(b) ?? 0) - (getYVal(a) ?? 0))[0];
    pick(bestOpen);

    const midClosed = frontier.find(
      (m) =>
        m.weightType === 'closed' &&
        m.id !== sortedByY[0]?.id &&
        (getModelPrice(m, priceMetric) ?? 0) >= 0.8 &&
        (getModelPrice(m, priceMetric) ?? 0) <= 5
    );
    pick(midClosed);

    const lowCostGood = frontier.find(
      (m) => (getYVal(m) ?? 0) >= minY + (maxY - minY) * 0.45 && (getModelPrice(m, priceMetric) ?? 99) < 0.15
    );
    pick(lowCostGood);

    if (frontier.length >= 4 && chosen.length < 5) {
      const idx = Math.floor(frontier.length * 0.72);
      pick(frontier[idx]);
    }

    const candidates: LabelCandidate[] = chosen.map((m) => {
      const px = xScale(getModelPrice(m, priceMetric)!);
      const yVal = getYVal(m)!;
      const py = yScale(yVal);
      const isRightSide = px > pad.left + plotW * 0.6;
      return {
        id: m.id,
        anchorX: px,
        anchorY: py,
        labelY: py - (m.id === sortedByY[0]?.id ? 2 : 10),
        text: m.name,
        subtext:
          yAxisMetric === 'eki'
            ? `EKI ${yVal.toFixed(1)}% · ${formatPrice(getModelPrice(m, priceMetric))}`
            : `ECI ${yVal.toFixed(1)} · ${formatPrice(getModelPrice(m, priceMetric))}`,
        side: isRightSide ? 'left' : 'right',
        color: m.weightType === 'open' ? '#8f2f1b' : '#12335b',
      };
    });

    return resolveLabelCollisions(candidates, 34, pad.top + 16, pad.top + plotH - 18);
  }, [frontier, priceMetric, minLogX, maxLogX, minY, maxY, yAxisMetric, showLabels]);

  const metricLabel =
    priceMetric === 'input'
      ? pick(lang, 'Input Price (USD / 1M tokens, log scale)', 'Sisendhind (USD / 1M tokenit, log-skaala)')
      : priceMetric === 'output'
        ? pick(lang, 'Output Price (USD / 1M tokens, log scale)', 'Väljundhind (USD / 1M tokenit, log-skaala)')
        : pick(lang, 'Blended 3:1 API Price (USD / 1M tokens, log scale)', '3:1 segahind (USD / 1M tokenit, log-skaala)');

  return (
    <section className="editorial-section" id="pareto-section" aria-labelledby="pareto-heading">
      <div className="eyebrow">
        {pick(lang, 'Fig. 1 / Capability & Cost', 'Joonis 1 / Võimekus ja hind')}
      </div>
      <h2 id="pareto-heading" className="h2-title" style={{ marginTop: 6 }}>
        {storyHeadline}
      </h2>
      <p className="section-subtitle">{storySubheadline}</p>

      <div className="controls-bar" role="region" aria-label={pick(lang, 'Pareto chart filters', 'Pareto graafiku filtrid')}>
        <div className="control-group">
          <span className="control-label">{pick(lang, 'Weights', 'Kaalud')}</span>
          <div className="segmented">
            {(
              [
                ['all', pick(lang, 'All', 'Kõik')],
                ['open', pick(lang, 'Open-Weight', 'Avatud')],
                ['closed', pick(lang, 'Closed-Weight', 'Suletud')],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`seg-btn ${weightFilter === val ? 'active' : ''}`}
                onClick={() => setWeightFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Release', 'Ilmunud')}</span>
          <div className="segmented">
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
                onClick={() => setEraFilter(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Price Axis', 'Hinnatelg')}</span>
          <div className="segmented">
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
                onClick={() => setPriceMetric(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Region', 'Piirkond')}</span>
          <div className="segmented">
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
                onClick={() => onBlocFilterChange(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Color', 'Värv')}</span>
          <div className="segmented">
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
                onClick={() => setHighlightMode(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Show', 'Näita')}</span>
          <div className="segmented">
            {(
              [
                ['top60', 'Top 60'],
                ['pareto', pick(lang, 'Pareto Only', 'Ainult Pareto')],
                ['all', pick(lang, 'All', 'Kõik')],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`seg-btn ${density === val ? 'active' : ''}`}
                onClick={() => setDensity(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Y-Axis', 'Y-telg')}</span>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${yAxisMetric === 'eci' ? 'active' : ''}`}
              onClick={() => setYAxisMetric('eci')}
            >
              {pick(lang, 'Global ECI', 'Üldine ECI')}
            </button>
            <button
              type="button"
              className={`seg-btn ${yAxisMetric === 'eki' ? 'active' : ''}`}
              onClick={() => setYAxisMetric('eki')}
            >
              {pick(lang, 'EKI Estonian (%)', 'EKI Eesti (%)')}
            </button>
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Lab', 'Labor')}</span>
          <select
            className="cvi-select"
            value={labFilter}
            onChange={(e) => setLabFilter(e.target.value)}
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

        <label className="toggle-chip">
          <input
            type="checkbox"
            checked={showLabels}
            onChange={(e) => setShowLabels(e.target.checked)}
          />
          <span>{pick(lang, 'Labels', 'Sildid')}</span>
        </label>

        <label className="toggle-chip">
          <input
            type="checkbox"
            checked={scaleByContext}
            onChange={(e) => setScaleByContext(e.target.checked)}
          />
          <span>{pick(lang, 'Size by context', 'Suurus kontekstist')}</span>
        </label>
      </div>

      <div className="figure-plate">
        <div className="legend-strip" aria-label={pick(lang, 'Chart visual encoding legend', 'Graafiku legend')}>
          <span className="legend-item">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <circle cx="7" cy="7" r="4.5" fill="#1d4e89" stroke="#ffffff" strokeWidth="1" />
            </svg>
            {pick(lang, 'Closed-weight', 'Suletud kaalud')}
          </span>
          <span className="legend-item">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path
                d="M7 1.5 L12.5 7 L7 12.5 L1.5 7 Z"
                fill="#c84b31"
                stroke="#ffffff"
                strokeWidth="1"
              />
            </svg>
            {pick(lang, 'Open-weight', 'Avatud kaalud')}
          </span>
          <span className="legend-item">
            <span className="legend-swatch-line" />
            {pick(lang, `Pareto frontier (${frontier.length} optimal)`, `Pareto piir (${frontier.length} parimat)`)}
          </span>
          {highlightMode === 'pareto' && (
            <span className="legend-item">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <circle cx="7" cy="7" r="4" fill="#c9c3b8" />
              </svg>
              {pick(lang, 'Dominated (higher cost or lower ECI)', 'Domineeritud (kallim või nõrgem)')}
            </span>
          )}
          {highlightMode === 'bloc' && (
            <>
              <span className="legend-item">
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4.5" fill={BLOC_COLORS.USA} />
                </svg>
                USA
              </span>
              <span className="legend-item">
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4.5" fill={BLOC_COLORS.China} />
                </svg>
                {pick(lang, 'China', 'Hiina')}
              </span>
              <span className="legend-item">
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4.5" fill={BLOC_COLORS['EU / Europe']} />
                </svg>
                {pick(lang, 'EU / Europe', 'EL / Euroopa')}
              </span>
            </>
          )}
        </div>

        <div className="chart-wrapper">
          <svg
            className="pareto-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="Scatter plot comparing Epoch Capabilities Index against API token price on a logarithmic scale with Pareto frontier line"
          >
            <defs>
              <linearGradient id="frontierAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1d4e89" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#1d4e89" stopOpacity="0.00" />
              </linearGradient>
            </defs>

            {/* Horizontal hairline gridlines only */}
            {yTicks.map((y) => {
              const py = yScale(y);
              return (
                <g key={y}>
                  <line
                    x1={pad.left}
                    y1={py}
                    x2={W - pad.right}
                    y2={py}
                    stroke="#e8e3d9"
                    strokeWidth={1}
                  />
                  <text
                    x={pad.left - 10}
                    y={py + 4}
                    textAnchor="end"
                    fontFamily="IBM Plex Mono, monospace"
                    fontSize={10.5}
                    fill="#736d63"
                  >
                    {yAxisMetric === 'eki' ? `${y}%` : y}
                  </text>
                </g>
              );
            })}

            {frontierAreaPath && <path d={frontierAreaPath} fill="url(#frontierAreaGrad)" />}

            {/* Subtle vertical log-price guides */}
            {xTicks.map((v) => {
              const px = xScale(v);
              return (
                <g key={v}>
                  <line
                    x1={px}
                    y1={pad.top + plotH}
                    x2={px}
                    y2={pad.top + plotH + 5}
                    stroke="#736d63"
                    strokeWidth={1}
                  />
                  <line
                    x1={px}
                    y1={pad.top}
                    x2={px}
                    y2={pad.top + plotH}
                    stroke="#f1ede6"
                    strokeWidth={1}
                  />
                  <text
                    x={px}
                    y={pad.top + plotH + 21}
                    textAnchor="middle"
                    fontFamily="IBM Plex Mono, monospace"
                    fontSize={10.5}
                    fill="#736d63"
                  >
                    {formatPriceShort(v)}
                  </text>
                </g>
              );
            })}

            {/* Crisp carbon ink X baseline */}
            <line
              x1={pad.left}
              y1={pad.top + plotH}
              x2={W - pad.right}
              y2={pad.top + plotH}
              stroke="#161616"
              strokeWidth={1.2}
            />

            {/* Refined italic editorial direction note (no pill box) */}
            <text
              x={pad.left + 8}
              y={pad.top + 14}
              fontFamily="Newsreader, Georgia, serif"
              fontStyle="italic"
              fontSize={13}
              fill="#736d63"
            >
              ↖ {pick(lang, 'Higher capability, lower cost', 'Suurem võimekus, madalam hind')}
            </text>

            {/* Pareto Frontier Line */}
            {frontierPath && (
              <path
                d={frontierPath}
                fill="none"
                stroke="#161616"
                strokeWidth={2}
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
                let fill = '#c9c3b8';
                let opacity = hovered ? 0.25 : 0.78;
                if (highlightMode === 'weight') {
                  fill = m.weightType === 'open' ? '#c84b31' : '#1d4e89';
                  opacity = hovered ? 0.2 : 0.62;
                } else if (highlightMode === 'bloc') {
                  fill = getBlocColor(m);
                  opacity = hovered ? 0.2 : 0.72;
                } else if (highlightMode === 'lab') {
                  fill = getLabColor(m.organization);
                  opacity = hovered ? 0.2 : 0.68;
                }

                return m.weightType === 'open' ? (
                  <path
                    key={m.id}
                    d={diamondPath(cx, cy, r)}
                    fill={fill}
                    fillOpacity={opacity}
                    stroke="#ffffff"
                    strokeWidth={0.9}
                    className="chart-point"
                    onMouseEnter={(e) => setHovered({ model: m, x: e.clientX, y: e.clientY })}
                    onMouseMove={(e) => setHovered({ model: m, x: e.clientX, y: e.clientY })}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onSelectModel(m.id)}
                  />
                ) : (
                  <circle
                    key={m.id}
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={fill}
                    fillOpacity={opacity}
                    stroke="#ffffff"
                    strokeWidth={0.9}
                    className="chart-point"
                    onMouseEnter={(e) => setHovered({ model: m, x: e.clientX, y: e.clientY })}
                    onMouseMove={(e) => setHovered({ model: m, x: e.clientX, y: e.clientY })}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onSelectModel(m.id)}
                  />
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
                const r = pointRadius(m, frontierIds.has(m.id), isSelected);
                const baseFill =
                  highlightMode === 'lab'
                    ? getLabColor(m.organization)
                    : highlightMode === 'bloc'
                      ? getBlocColor(m)
                      : m.weightType === 'open'
                        ? '#c84b31'
                        : '#1d4e89';
                const strokeColor = isSelected ? '#b57c14' : '#161616';
                const strokeW = isSelected ? 2.6 : 1.4;

                return (
                  <g key={m.id}>
                    {isSelected && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r + 5}
                        fill="#fbf2df"
                        fillOpacity={0.85}
                        stroke="#b57c14"
                        strokeWidth={1.5}
                        strokeDasharray="3 2"
                      />
                    )}
                    {m.weightType === 'open' ? (
                      <path
                        d={diamondPath(cx, cy, r + 1)}
                        fill={baseFill}
                        stroke={strokeColor}
                        strokeWidth={strokeW}
                        className="chart-point"
                        onMouseEnter={(e) => setHovered({ model: m, x: e.clientX, y: e.clientY })}
                        onMouseMove={(e) => setHovered({ model: m, x: e.clientX, y: e.clientY })}
                        onMouseLeave={() => setHovered(null)}
                        onClick={() => onSelectModel(m.id)}
                      />
                    ) : (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r}
                        fill={baseFill}
                        stroke={strokeColor}
                        strokeWidth={strokeW}
                        className="chart-point"
                        onMouseEnter={(e) => setHovered({ model: m, x: e.clientX, y: e.clientY })}
                        onMouseMove={(e) => setHovered({ model: m, x: e.clientX, y: e.clientY })}
                        onMouseLeave={() => setHovered(null)}
                        onClick={() => onSelectModel(m.id)}
                      />
                    )}
                  </g>
                );
              })}

            {/* Direct collision-free editorial labels */}
            {calloutLabels.map((lbl) => {
              const tx = lbl.side === 'left' ? lbl.anchorX - 18 : lbl.anchorX + 18;
              const anchor = lbl.side === 'left' ? 'end' : 'start';
              return (
                <g key={lbl.id} pointerEvents="none">
                  <line
                    x1={lbl.anchorX}
                    y1={lbl.anchorY}
                    x2={lbl.side === 'left' ? lbl.anchorX - 13 : lbl.anchorX + 13}
                    y2={lbl.labelY}
                    stroke="#9b9488"
                    strokeWidth={0.9}
                  />
                  <text
                    x={tx}
                    y={lbl.labelY - 1}
                    textAnchor={anchor}
                    fontFamily="IBM Plex Sans, sans-serif"
                    fontSize={11.5}
                    fontWeight={600}
                    fill={lbl.color}
                    stroke="#ffffff"
                    strokeWidth={3.5}
                    paintOrder="stroke"
                  >
                    {lbl.text}
                  </text>
                  <text
                    x={tx}
                    y={lbl.labelY + 12}
                    textAnchor={anchor}
                    fontFamily="IBM Plex Mono, monospace"
                    fontSize={9.5}
                    fontWeight={500}
                    fill="#4a463f"
                    stroke="#ffffff"
                    strokeWidth={3}
                    paintOrder="stroke"
                  >
                    {lbl.subtext}
                  </text>
                </g>
              );
            })}

            {/* Axis Titles */}
            <text
              x={pad.left + plotW / 2}
              y={H - 12}
              textAnchor="middle"
              fontFamily="IBM Plex Sans, sans-serif"
              fontSize={11.5}
              fontWeight={600}
              fill="#4a463f"
            >
              {metricLabel}
            </text>
            <text
              transform={`translate(16 ${pad.top + plotH / 2}) rotate(-90)`}
              textAnchor="middle"
              fontFamily="IBM Plex Sans, sans-serif"
              fontSize={11.5}
              fontWeight={600}
              fill="#4a463f"
            >
              {yAxisMetric === 'eki'
                ? 'EKI Mõõdupuu — Estonian (%)'
                : 'Epoch Capabilities Index (ECI)'}
            </text>
          </svg>
        </div>

        <div className="chart-footnote">
          <span>
            {lang === 'en' ? (
              <>
                Showing <strong>{filteredModels.length}</strong> models with verified pricing &gt;
                $0.005/1M. Click any point to highlight it in the matrix below.
              </>
            ) : (
              <>
                Näidatakse <strong>{filteredModels.length}</strong> mudelit hinnaga &gt;
                $0.005/1M. Klõpsa punktil, et tõsta mudel maatriksis esile.
              </>
            )}
          </span>
          <span>
            {pick(lang, 'Blended price =', 'Segahind =')}{' '}
            <span className="mono">(3 × Input + Output) / 4</span> ·{' '}
            {pick(lang, 'Y-axis truncated to active range (non-zero baseline noted).', 'Y-telg lõigatud aktiivsesse vahemikku (mitte-null algus).')}
          </span>
        </div>
      </div>

      {hovered && (
        <div
          className="floating-tooltip"
          style={{
            left: Math.min(window.innerWidth - 300, hovered.x + 16),
            top: Math.max(12, Math.min(window.innerHeight - 250, hovered.y - 16)),
          }}
        >
          <div className="tt-head">
            <div>
              <div className="tt-name">{hovered.model.name}</div>
              <div className="tt-org">
                {hovered.model.organization} · {formatDateShort(hovered.model.releaseDate)}
              </div>
            </div>
            <span
              className={`badge ${hovered.model.weightType === 'open' ? 'badge-open' : 'badge-closed'}`}
            >
              {hovered.model.weightType === 'open' ? 'Open' : 'Closed'}
            </span>
          </div>

          <div className="tt-grid">
            <span className="tt-key">ECI Score (95% CI)</span>
            <span className="tt-val">
              {hovered.model.eci.toFixed(1)} ({hovered.model.eciCiLow.toFixed(0)}–
              {hovered.model.eciCiHigh.toFixed(0)})
            </span>
            <span className="tt-key">Blended (3:1) / 1M</span>
            <span className="tt-val">{formatPrice(hovered.model.blendedPricePer1M)}</span>
            <span className="tt-key">Input / Output / 1M</span>
            <span className="tt-val">
              {formatPrice(hovered.model.inputPricePer1M)} /{' '}
              {formatPrice(hovered.model.outputPricePer1M)}
            </span>
            <span className="tt-key">Context Window</span>
            <span className="tt-val">{formatContext(hovered.model.contextLength)}</span>
            <span className="tt-key">Region / Origin</span>
            <span className="tt-val">
              {getRegionBloc(hovered.model)}
              {isJointCountry(hovered.model) ? ' (joint)' : ''}
            </span>
            {hovered.model.benchmarks.eki_et !== null &&
              hovered.model.benchmarks.eki_et !== undefined && (
                <>
                  <span className="tt-key">EKI Estonian</span>
                  <span className="tt-val">
                    {hovered.model.benchmarks.eki_et.toFixed(1)}%
                  </span>
                </>
              )}
            <span className="tt-key">Price Source</span>
            <span className="tt-val">{hovered.model.priceSource ?? '—'}</span>
            {frontierIds.has(hovered.model.id) && (
              <>
                <span className="tt-key">Status</span>
                <span className="tt-val" style={{ color: '#e6c681' }}>
                  Pareto Optimal
                </span>
              </>
            )}
          </div>
          <div className="tt-hint">
            {pick(lang, 'Click to highlight in Capability Matrix ↓', 'Klõpsa, et tõsta maatriksis esile ↓')}
          </div>
        </div>
      )}
    </section>
  );
};
