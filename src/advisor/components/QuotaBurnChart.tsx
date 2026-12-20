import React, { useEffect, useMemo, useState } from 'react';
import type { ModelRecord } from '../../types/llm';
import { formatPrice, formatPriceShort } from '../../utils/format';
import {
  CHINA_SPOTLIGHT_MODELS,
  findModelByName,
  type FocusedProviderFilter,
  isChinaProvider,
  PROVIDER_TIER_PAIRS,
  type ProviderKey,
} from '../data/plans';

interface QuotaBurnChartProps {
  models: ModelRecord[];
  focusedProvider: FocusedProviderFilter;
  onFocusProviderChange: (p: FocusedProviderFilter) => void;
}

type YMetric = 'eci' | 'eki';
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

export const QuotaBurnChart: React.FC<QuotaBurnChartProps> = ({
  models,
  focusedProvider,
  onFocusProviderChange,
}) => {
  // Calm default: Top 3 ($20 subscriptions) instead of all 7 overlapping arrows
  const [selectedProviders, setSelectedProviders] = useState<Set<ProviderKey>>(
    () => new Set<ProviderKey>(TOP3_SET)
  );
  const [preset, setPreset] = useState<PresetKey>('top3');
  const [yMetric, setYMetric] = useState<YMetric>('eci');
  const [priceCeiling, setPriceCeiling] = useState<PriceCeiling>('all');
  const [showMidTiers, setShowMidTiers] = useState<boolean>(true);
  const [showSavingsLabels, setShowSavingsLabels] = useState<boolean>(true);
  const [hoveredProvider, setHoveredProvider] = useState<string | null>(null);
  const [hovered, setHovered] = useState<{
    model: ModelRecord;
    providerLabel: string;
    role: 'sweet' | 'heavy' | 'mid';
    x: number;
    y: number;
  } | null>(null);

  // Sync external clicks from NeedsRecommender or PlanNeedsMatrix
  useEffect(() => {
    if (focusedProvider === 'all') return;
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

  const getY = (m: ModelRecord): number | null => {
    if (yMetric === 'eki') {
      const v = m.benchmarks.eki_et;
      return v === null || v === undefined ? null : v;
    }
    return m.eci;
  };

  const maxPriceVal = priceCeiling === '1' ? 1.05 : priceCeiling === '4' ? 4.2 : Infinity;

  // Build provider series (for EKI mode, fall back gracefully to provider's top/sweet EKI-evaluated models)
  const visiblePairs = useMemo(() => {
    return PROVIDER_TIER_PAIRS.filter((pair) => selectedProviders.has(pair.provider))
      .map((pair) => {
        const heavyOrig = findModelByName(models, pair.heavyModelName);
        const sweetOrig = findModelByName(models, pair.sweetSpotModelName);
        const midsOrig = pair.midTierModelNames
          .map((n) => findModelByName(models, n))
          .filter((m): m is ModelRecord => m !== null && m.blendedPricePer1M !== null);

        // Gather all candidate models in this provider ladder
        const ladder = [heavyOrig, ...midsOrig, sweetOrig].filter(
          (m): m is ModelRecord =>
            m !== null &&
            m.blendedPricePer1M !== null &&
            m.blendedPricePer1M <= maxPriceVal &&
            getY(m) !== null
        );

        // For EKI mode, if fewer than 2 ladder models have EKI scores, pull all EKI-scored models from same org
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

        // Sort by price descending so heavy (rightmost) -> sweet (leftmost)
        const byPriceDesc = [...points].sort(
          (a, b) => (b.blendedPricePer1M ?? 0) - (a.blendedPricePer1M ?? 0)
        );
        const heavy = byPriceDesc[0];
        const sweet = byPriceDesc[byPriceDesc.length - 1];
        const mids = byPriceDesc.slice(1, -1);

        const canArrow = heavy.id !== sweet.id && !!heavy.blendedPricePer1M && !!sweet.blendedPricePer1M;
        const burnRatio = canArrow ? heavy.blendedPricePer1M! / sweet.blendedPricePer1M! : null;
        const yDiff = canArrow ? getY(sweet)! - getY(heavy)! : null;

        return { pair, heavy, mids, sweet, canArrow, burnRatio, yDiff };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [models, selectedProviders, yMetric, maxPriceVal]);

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

  // Dynamic axis scaling so filtered views fill the frame cleanly
  const { minLogX, maxLogX, minY, maxY, xTicks, yTicks } = useMemo(() => {
    const prices: number[] = [];
    const ys: number[] = [];
    for (const vp of visiblePairs) {
      for (const m of [vp.heavy, ...vp.mids, vp.sweet]) {
        if (m.blendedPricePer1M) prices.push(m.blendedPricePer1M);
        const y = getY(m);
        if (y !== null) ys.push(y);
      }
    }
    for (const s of spotlightModels) {
      if (s.model.blendedPricePer1M) prices.push(s.model.blendedPricePer1M);
      const y = getY(s.model);
      if (y !== null) ys.push(y);
    }

    const minP = prices.length ? Math.min(...prices) : 0.08;
    const maxP = prices.length ? Math.max(...prices) : 16;
    const xLo = Math.log10(Math.max(0.05, minP * 0.65));
    const xHi = Math.log10(Math.max(minP * 2, maxP * 1.45));

    const candX = [0.06, 0.08, 0.1, 0.15, 0.2, 0.3, 0.5, 1, 2, 4, 8, 16];
    const xt = candX.filter((v) => Math.log10(v) >= xLo && Math.log10(v) <= xHi);

    const rawMinY = ys.length ? Math.min(...ys) : yMetric === 'eki' ? 45 : 152;
    const rawMaxY = ys.length ? Math.max(...ys) : yMetric === 'eki' ? 80 : 176;
    const yPad = yMetric === 'eki' ? 4 : 3;
    const yLo = Math.floor((rawMinY - yPad) / 5) * 5;
    const yHi = Math.ceil((rawMaxY + yPad) / 5) * 5;
    const yStep = yHi - yLo > 32 ? 10 : 5;
    const yt: number[] = [];
    for (let v = yLo; v <= yHi; v += yStep) yt.push(v);

    return { minLogX: xLo, maxLogX: xHi, minY: yLo, maxY: yHi, xTicks: xt, yTicks: yt };
  }, [visiblePairs, spotlightModels, yMetric]);

  const W = 980;
  const H = 440;
  const pad = { top: 34, right: 76, bottom: 56, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const xScale = (p: number) =>
    pad.left + ((Math.log10(p) - minLogX) / (maxLogX - minLogX || 1)) * plotW;
  const yScale = (v: number) =>
    pad.top + plotH - ((v - minY) / (maxY - minY || 1)) * plotH;

  // Keep mid-tier text labels quiet unless focused (<= 2 providers) or hovered
  const activeCount = visiblePairs.length;

  return (
    <section className="editorial-section" id="burn-chart" aria-labelledby="burn-heading">
      <div className="eyebrow">Joonis 1 / Limiidikulu ja võimekuse redel</div>
      <h2 id="burn-heading" className="h2-title" style={{ marginTop: 6 }}>
        {yMetric === 'eki'
          ? 'Eesti keeles kukub osa „Sweet Spot“ mudeleid järsult — võrdle EKI mõõdupuu järgi'
          : 'Paketi sees säästab „Sweet Spot“ mudel 2.7× kuni 57× kulu väikese ECI kaotusega'}
      </h2>
      <p className="section-subtitle">
        {yMetric === 'eki'
          ? 'Lülitusid EKI Keelemudelite mõõdupuu (%) teljele: näiteks GPT-6.1 Terra (67.6%) ja Gemini 3.8 Flash (68.9%) püsivad eesti keeles tugevad, Claude Sonnet 5.5 (52.1%) langeb aga järsult.'
          : 'Vaikimisi on ees ainult 3 põhipakkujat (ChatGPT, Claude, Gemini), et graafik püsiks puhas. Kasuta allolevaid kiirvalikuid või lülita üksikuid pakkujaid sisse ja välja.'}
      </p>

      {/* Main filter bar */}
      <div className="controls-bar" role="region" aria-label="Graafiku filtrid">
        <div className="control-group">
          <span className="control-label">Kiirvalik</span>
          <div className="segmented">
            {(
              [
                ['top3', 'Top 3 ($20)'],
                ['china', 'Hiina (CN)'],
                ['budget', 'Sääst (≤ $4)'],
                ['all', 'Kõik (8)'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${preset === k ? 'active' : ''}`}
                onClick={() => applyPreset(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">Y-telg</span>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${yMetric === 'eci' ? 'active' : ''}`}
              onClick={() => setYMetric('eci')}
            >
              Üldine ECI
            </button>
            <button
              type="button"
              className={`seg-btn ${yMetric === 'eki' ? 'active' : ''}`}
              onClick={() => setYMetric('eki')}
            >
              EKI Eesti keel (%)
            </button>
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">Hinnalagi</span>
          <div className="segmented">
            {(
              [
                ['all', 'Kõik'],
                ['4', '≤ $4'],
                ['1', '≤ $1'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${priceCeiling === k ? 'active' : ''}`}
                onClick={() => setPriceCeiling(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <label className="toggle-chip">
            <input
              type="checkbox"
              checked={showMidTiers}
              onChange={(e) => setShowMidTiers(e.target.checked)}
            />
            <span>Vahetasemed</span>
          </label>
          <label className="toggle-chip">
            <input
              type="checkbox"
              checked={showSavingsLabels}
              onChange={(e) => setShowSavingsLabels(e.target.checked)}
            />
            <span>Säästusildid</span>
          </label>
        </div>
      </div>

      {/* Multi-select provider chips */}
      <div className="provider-chip-row" role="group" aria-label="Lülita pakkujaid sisse ja välja">
        <span className="control-label">Pakkujad:</span>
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
                style={{ backgroundColor: isOn ? pair.color : '#c9c3b8' }}
              />
              <span>{SHORT_LABEL[pair.provider] ?? pair.label}</span>
              {isChinaProvider(pair.provider) && (
                <span className="mono" style={{ fontSize: 9, opacity: 0.65 }}>
                  CN
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="figure-plate">
        <div className="legend-strip">
          <span className="legend-item">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <circle cx="7" cy="7" r="4.5" fill="#ffffff" stroke="#161616" strokeWidth="1.8" />
            </svg>
            Raske tippmudel (20% jaoks)
          </span>
          {showMidTiers && (
            <span className="legend-item">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <circle cx="6" cy="6" r="3.5" fill="#736d63" stroke="#ffffff" strokeWidth="1" />
              </svg>
              Vahetase (hiirega peal näed nime)
            </span>
          )}
          <span className="legend-item">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path
                d="M7 1.2 L12.8 7 L7 12.8 L1.2 7 Z"
                fill="#1d4e89"
                stroke="#161616"
                strokeWidth="1"
              />
            </svg>
            „Sweet Spot“ (80% igapäev)
          </span>
          <span style={{ marginLeft: 'auto', fontSize: 11.5, color: 'var(--ink-muted)' }}>
            Liigu hiirega punkti peale, et teised pakkujad hajutada.
          </span>
        </div>

        <div className="chart-wrapper">
          <svg
            className="pareto-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="Filtreeritav limiidikulu ja võimekuse graafik"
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
                    stroke="#f1ede6"
                    strokeWidth={1}
                  />
                  <line
                    x1={px}
                    y1={pad.top + plotH}
                    x2={px}
                    y2={pad.top + plotH + 5}
                    stroke="#736d63"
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

            <line
              x1={pad.left}
              y1={pad.top + plotH}
              x2={W - pad.right}
              y2={pad.top + plotH}
              stroke="#161616"
              strokeWidth={1.2}
            />

            <text
              x={pad.left + 8}
              y={pad.top + 14}
              fontFamily="Newsreader, Georgia, serif"
              fontStyle="italic"
              fontSize={13}
              fill="#736d63"
            >
              ↖ Pikem limiit &amp; kõrge võimekus
            </text>

            {/* Visible provider arrows & models */}
            {visiblePairs.map(({ pair, heavy, mids, sweet, canArrow, burnRatio, yDiff }) => {
              const isDimmed = hoveredProvider !== null && hoveredProvider !== pair.provider;
              const isFocused = hoveredProvider === pair.provider;
              const x1 = xScale(heavy.blendedPricePer1M!);
              const y1 = yScale(getY(heavy)!);
              const x2 = xScale(sweet.blendedPricePer1M!);
              const y2 = yScale(getY(sweet)!);

              const dx = x2 - x1;
              const dy = y2 - y1;
              const dist = Math.hypot(dx, dy) || 1;
              const sx = x1 + (dx / dist) * 10;
              const sy = y1 + (dy / dist) * 10;
              const ex = x2 - (dx / dist) * 12;
              const ey = y2 - (dy / dist) * 12;
              const mx = (sx + ex) / 2;
              const my = (sy + ey) / 2;

              const showSavings =
                canArrow && burnRatio && yDiff !== null && (showSavingsLabels && (activeCount <= 3 || isFocused));
              const showMidText = isFocused || activeCount <= 2;

              return (
                <g
                  key={pair.provider}
                  style={{ opacity: isDimmed ? 0.14 : 1, transition: 'opacity 0.16s ease' }}
                >
                  {canArrow && (
                    <line
                      x1={sx}
                      y1={sy}
                      x2={ex}
                      y2={ey}
                      stroke={pair.color}
                      strokeWidth={isFocused ? 2.8 : 2.1}
                      markerEnd={`url(#arrow-${pair.provider})`}
                    />
                  )}

                  {showSavings && burnRatio && yDiff !== null && (
                    <text
                      x={mx}
                      y={my + (pair.provider === 'anthropic' || pair.provider === 'glm' || pair.provider === 'meta' ? 18 : -13)}
                      textAnchor="middle"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize={9.5}
                      fontWeight={700}
                      fill={pair.color}
                      stroke="#ffffff"
                      strokeWidth={3.5}
                      paintOrder="stroke"
                      pointerEvents="none"
                    >
                      {burnRatio >= 10 ? Math.round(burnRatio) : burnRatio.toFixed(1)}× odavam (
                      {yDiff >= 0 ? `+${yDiff.toFixed(1)}` : yDiff.toFixed(1)}
                      {yMetric === 'eki' ? '%' : ''})
                    </text>
                  )}

                  {showMidTiers &&
                    mids.map((m, idx) => {
                      const mxp = xScale(m.blendedPricePer1M!);
                      const myp = yScale(getY(m)!);
                      return (
                        <g key={m.id}>
                          <circle
                            cx={mxp}
                            cy={myp}
                            r={4.8}
                            fill={pair.color}
                            stroke="#ffffff"
                            strokeWidth={1.3}
                            className="chart-point"
                            onMouseEnter={(e) => {
                              setHoveredProvider(pair.provider);
                              setHovered({
                                model: m,
                                providerLabel: pair.label,
                                role: 'mid',
                                x: e.clientX,
                                y: e.clientY,
                              });
                            }}
                            onMouseMove={(e) =>
                              setHovered({
                                model: m,
                                providerLabel: pair.label,
                                role: 'mid',
                                x: e.clientX,
                                y: e.clientY,
                              })
                            }
                            onMouseLeave={() => {
                              setHovered(null);
                              setHoveredProvider(null);
                            }}
                          />
                          {showMidText && (
                            <text
                              x={mxp}
                              y={myp + (idx % 2 === 0 ? -11 : 16)}
                              textAnchor="middle"
                              fontFamily="IBM Plex Mono, monospace"
                              fontSize={9.2}
                              fontWeight={600}
                              fill="#4a463f"
                              stroke="#ffffff"
                              strokeWidth={3}
                              paintOrder="stroke"
                              pointerEvents="none"
                            >
                              {m.name}
                            </text>
                          )}
                        </g>
                      );
                    })}

                  {/* Heavy flagship */}
                  {canArrow && (
                    <>
                      <circle
                        cx={x1}
                        cy={y1}
                        r={6.5}
                        fill="#ffffff"
                        stroke={pair.color}
                        strokeWidth={2.4}
                        className="chart-point"
                        onMouseEnter={(e) => {
                          setHoveredProvider(pair.provider);
                          setHovered({
                            model: heavy,
                            providerLabel: pair.label,
                            role: 'heavy',
                            x: e.clientX,
                            y: e.clientY,
                          });
                        }}
                        onMouseMove={(e) =>
                          setHovered({
                            model: heavy,
                            providerLabel: pair.label,
                            role: 'heavy',
                            x: e.clientX,
                            y: e.clientY,
                          })
                        }
                        onMouseLeave={() => {
                          setHovered(null);
                          setHoveredProvider(null);
                        }}
                      />
                      {(activeCount <= 5 || isFocused) && (
                        <text
                          x={x1}
                          y={y1 + (pair.provider === 'anthropic' ? 18 : -11)}
                          textAnchor={x1 > W - pad.right - 70 ? 'end' : 'middle'}
                          fontFamily="IBM Plex Sans, sans-serif"
                          fontSize={10.5}
                          fontWeight={600}
                          fill="#4a463f"
                          stroke="#ffffff"
                          strokeWidth={3}
                          paintOrder="stroke"
                          pointerEvents="none"
                        >
                          {heavy.name}
                        </text>
                      )}
                    </>
                  )}

                  {/* Sweet Spot diamond */}
                  <path
                    d={`M ${x2} ${y2 - 7.5} L ${x2 + 7.5} ${y2} L ${x2} ${y2 + 7.5} L ${x2 - 7.5} ${y2} Z`}
                    fill={pair.color}
                    stroke="#161616"
                    strokeWidth={1.2}
                    className="chart-point"
                    onMouseEnter={(e) => {
                      setHoveredProvider(pair.provider);
                      setHovered({
                        model: sweet,
                        providerLabel: pair.label,
                        role: 'sweet',
                        x: e.clientX,
                        y: e.clientY,
                      });
                    }}
                    onMouseMove={(e) =>
                      setHovered({
                        model: sweet,
                        providerLabel: pair.label,
                        role: 'sweet',
                        x: e.clientX,
                        y: e.clientY,
                      })
                    }
                    onMouseLeave={() => {
                      setHovered(null);
                      setHoveredProvider(null);
                    }}
                  />
                  <text
                    x={x2 < pad.left + 115 ? x2 + 12 : x2 - 11}
                    y={y2 + (pair.provider === 'anthropic' ? 17 : 4)}
                    textAnchor={x2 < pad.left + 115 ? 'start' : 'end'}
                    fontFamily="IBM Plex Sans, sans-serif"
                    fontSize={10.8}
                    fontWeight={700}
                    fill={pair.color}
                    stroke="#ffffff"
                    strokeWidth={3.5}
                    paintOrder="stroke"
                    pointerEvents="none"
                  >
                    {sweet.name}
                  </text>
                </g>
              );
            })}

            {/* China spotlight standalone models */}
            {spotlightModels.map(({ model, org, color }) => {
              const isDimmed = hoveredProvider !== null && hoveredProvider !== model.id;
              const cx = xScale(model.blendedPricePer1M!);
              const cy = yScale(getY(model)!);
              return (
                <g
                  key={model.id}
                  style={{ opacity: isDimmed ? 0.14 : 1, transition: 'opacity 0.16s ease' }}
                >
                  <rect
                    x={cx - 5.5}
                    y={cy - 5.5}
                    width={11}
                    height={11}
                    rx={1.5}
                    fill={color}
                    stroke="#161616"
                    strokeWidth={1.1}
                    className="chart-point"
                    onMouseEnter={(e) => {
                      setHoveredProvider(model.id);
                      setHovered({
                        model,
                        providerLabel: `${org} (Hiina)`,
                        role: 'mid',
                        x: e.clientX,
                        y: e.clientY,
                      });
                    }}
                    onMouseMove={(e) =>
                      setHovered({
                        model,
                        providerLabel: `${org} (Hiina)`,
                        role: 'mid',
                        x: e.clientX,
                        y: e.clientY,
                      })
                    }
                    onMouseLeave={() => {
                      setHovered(null);
                      setHoveredProvider(null);
                    }}
                  />
                  <text
                    x={cx + (model.name === 'Tencent Hy4' ? -9 : 9)}
                    y={cy - 6}
                    textAnchor={model.name === 'Tencent Hy4' ? 'end' : 'start'}
                    fontFamily="IBM Plex Sans, sans-serif"
                    fontSize={10.5}
                    fontWeight={700}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth={3.5}
                    paintOrder="stroke"
                    pointerEvents="none"
                  >
                    {model.name}
                  </text>
                </g>
              );
            })}

            {visiblePairs.length === 0 && spotlightModels.length === 0 && (
              <text
                x={W / 2}
                y={H / 2}
                textAnchor="middle"
                fontFamily="IBM Plex Sans, sans-serif"
                fontSize={13}
                fill="#736d63"
              >
                Ükski mudel ei vasta praegustele filtritele — tõsta hinnalage või vali teine pakkuja.
              </text>
            )}

            <text
              x={pad.left + plotW / 2}
              y={H - 12}
              textAnchor="middle"
              fontFamily="IBM Plex Sans, sans-serif"
              fontSize={11.5}
              fontWeight={600}
              fill="#4a463f"
            >
              Suhteline arvutuskulu / limiidikoormus (3:1 segahind USD / 1M tokenit, log-skaala)
            </text>
            <text
              transform={`translate(16 ${pad.top + plotH / 2}) rotate(-90)`}
              textAnchor="middle"
              fontFamily="IBM Plex Sans, sans-serif"
              fontSize={11.5}
              fontWeight={600}
              fill="#4a463f"
            >
              {yMetric === 'eki'
                ? 'EKI Mõõdupuu — Eesti keel (%)'
                : 'Epoch Capabilities Index (ECI)'}
            </text>
          </svg>
        </div>

        <div className="chart-footnote">
          <span>
            NB: videomudel <strong>Muse Video 2</strong> ($0.08/sek) on võrdluses{' '}
            <strong>Joonisel 2 (Video &amp; pilt)</strong>.
          </span>
          <span>
            Näidatakse <strong>{visiblePairs.length}</strong> pakkuja redelit ·{' '}
            {visiblePairs.length === 1
              ? visiblePairs[0].pair.quotaContext
              : 'Mida vähem pakkujaid valid, seda selgemalt paistavad vahetasemete nimed.'}
          </span>
        </div>
      </div>

      {hovered && (
        <div
          className="floating-tooltip"
          style={{
            left: Math.min(window.innerWidth - 305, hovered.x + 16),
            top: Math.max(12, Math.min(window.innerHeight - 230, hovered.y - 16)),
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
                ? '80% igapäev'
                : hovered.role === 'mid'
                  ? 'Vahetase'
                  : '20% tipp'}
            </span>
          </div>
          <div className="tt-grid">
            <span className="tt-key">ECI skoor</span>
            <span className="tt-val">{hovered.model.eci.toFixed(1)}</span>
            {hovered.model.benchmarks.eki_et !== null &&
              hovered.model.benchmarks.eki_et !== undefined && (
                <>
                  <span className="tt-key">EKI eesti keel</span>
                  <span className="tt-val">{hovered.model.benchmarks.eki_et.toFixed(1)}%</span>
                </>
              )}
            <span className="tt-key">Segahind (3:1)</span>
            <span className="tt-val">{formatPrice(hovered.model.blendedPricePer1M)} / 1M</span>
            <span className="tt-key">$20 API maht</span>
            <span className="tt-val">
              {hovered.model.blendedPricePer1M
                ? `~${(20 / hovered.model.blendedPricePer1M).toFixed(1)}M tok.`
                : '—'}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
