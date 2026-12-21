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
    setShowSavingsLabels(key !== 'all');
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

  const activeEffort: ReasoningEffort = effortMode === 'compare' ? 'light' : effortMode;
  const isCompareMode = effortMode === 'compare';

  const getY = (m: ModelRecord): number | null => {
    if (yMetric === 'eki') {
      const v = m.benchmarks.eki_et;
      return v === null || v === undefined ? null : v;
    }
    return m.eci;
  };

  // X coordinate value in normalized burn-rate units (1× = Light turn at $1/1M blended)
  const getXRate = (m: ModelRecord, eff: ReasoningEffort = activeEffort): number | null => {
    return computeEffortBurnRate(m, eff);
  };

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
    const effortsToInclude: ReasoningEffort[] = isCompareMode
      ? ['light', 'high']
      : [activeEffort];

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
    const xLo = Math.log10(Math.max(0.05, minR * 0.65));
    const xHi = Math.log10(Math.max(minR * 2.5, maxR * 1.48));

    const candX = [0.06, 0.1, 0.2, 0.5, 1, 2, 4, 8, 16, 32, 64, 128];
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
  }, [visiblePairs, spotlightModels, yMetric, isCompareMode, activeEffort]);

  const W = 980;
  const H = 446;
  const pad = { top: 34, right: 80, bottom: 56, left: 60 };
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

  const xAxisTitle =
    xMetric === 'burn'
      ? pick(
          lang,
          `Quota burn speed (${isCompareMode ? 'Light → Medium → High' : EFFORT_META[activeEffort].label}, 1× = Light $1/1M base, log scale)`,
          `Limiidi kulumiskiirus (${isCompareMode ? 'Light → Medium → High' : EFFORT_META[activeEffort].label}, 1× = Light $1/1M baas, log-skaala)`
        )
      : xMetric === 'turns'
        ? pick(
            lang,
            `Estimated turns per 5h window (${isCompareMode ? 'Light → Medium → High' : EFFORT_META[activeEffort].label}, ~$1 compute, log scale)`,
            `Hinnanguline päringute arv 5h aknas (${isCompareMode ? 'Light → Medium → High' : EFFORT_META[activeEffort].label}, ~$1 arvutusmaht, log-skaala)`
          )
        : pick(
            lang,
            'Compute cost equivalent (USD / 4k base turn × 250, log scale)',
            'Arvutuskulu ekvivalent (USD / 4k baasturn × 250, log-skaala)'
          );

  const activeCount = visiblePairs.length;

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
              'Medium-aste suurendab kulu ~2.4× — jälgi, millal tasub see alla Light peale keerata'
            )
          : pick(
              lang,
              'Flagships burn quota 2.7× to 57× faster than the same plan’s Sweet Spot',
              'Tippmudelid põletavad limiiti 2.7× kuni 57× kiiremini kui sama paketi „Sweet Spot“'
            );

  return (
    <section className="editorial-section" id="burn-chart" aria-labelledby="burn-heading">
      <div className="eyebrow">
        {pick(lang, 'Fig. 1 / Quota Burn Speed & Effort', 'Joonis 1 / Limiidi kulumiskiirus & mõtlemisaste')}
      </div>
      <h2 id="burn-heading" className="h2-title" style={{ marginTop: 6 }}>
        {headline}
      </h2>
      <p className="section-subtitle">
        {isCompareMode
          ? pick(
              lang,
              'Horizontal spans trace each model across Light → Medium → High reasoning: hidden thinking tokens are billed as output tokens by every major lab.',
              'Horisontaalsed ribad näitavad iga mudeli liikumist Light → Medium → High mõtlemisastmete vahel: peidetud mõtlemistokenid loetakse kõigi suurte pakkujate juures väljundtokeniteks.'
            )
          : pick(
              lang,
              'Switch reasoning effort (Light / Medium / High) to see how fast a model drains the same window, or click “Compare L/M/H” to view all three side by side.',
              'Vali mõtlemisaste (Light / Medium / High), et näha, kui kiiresti mudel sama limiidiakna ära põletab, või klõpsa „Võrdle L/M/H“ kõigi kolme võrdluseks korraga.'
            )}
      </p>

      {/* Main filter bar */}
      <div className="controls-bar" role="region" aria-label={pick(lang, 'Chart filters', 'Graafiku filtrid')}>
        <div className="control-group">
          <span className="control-label">{pick(lang, 'Effort', 'Mõtlemisaste')}</span>
          <div className="segmented">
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
                onClick={() => setEffortMode(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Preset', 'Kiirvalik')}</span>
          <div className="segmented">
            {(
              [
                ['top3', 'Top 3 ($20)'],
                ['china', pick(lang, 'China (CN)', 'Hiina (CN)')],
                ['budget', pick(lang, 'Value (≤ $4)', 'Sääst (≤ $4)')],
                ['all', pick(lang, 'All (8)', 'Kõik (8)')],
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
          <span className="control-label">{pick(lang, 'X-Axis', 'X-telg')}</span>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${xMetric === 'burn' ? 'active' : ''}`}
              onClick={() => setXMetric('burn')}
            >
              {pick(lang, 'Burn (×)', 'Kulukiirus (×)')}
            </button>
            <button
              type="button"
              className={`seg-btn ${xMetric === 'turns' ? 'active' : ''}`}
              onClick={() => setXMetric('turns')}
            >
              {pick(lang, 'Turns / 5h', 'Päringuid / 5h')}
            </button>
            <button
              type="button"
              className={`seg-btn ${xMetric === 'price' ? 'active' : ''}`}
              onClick={() => setXMetric('price')}
            >
              API $/1M
            </button>
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Y-Axis', 'Y-telg')}</span>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${yMetric === 'eci' ? 'active' : ''}`}
              onClick={() => setYMetric('eci')}
            >
              {pick(lang, 'Global ECI', 'Üldine ECI')}
            </button>
            <button
              type="button"
              className={`seg-btn ${yMetric === 'eki' ? 'active' : ''}`}
              onClick={() => setYMetric('eki')}
            >
              EKI (%)
            </button>
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Cap', 'Hinnalagi')}</span>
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
            <span>{pick(lang, 'Mid-tiers', 'Vahetasemed')}</span>
          </label>
          <label className="toggle-chip">
            <input
              type="checkbox"
              checked={showSavingsLabels}
              onChange={(e) => setShowSavingsLabels(e.target.checked)}
            />
            <span>{pick(lang, 'Savings labels', 'Säästusildid')}</span>
          </label>
        </div>
      </div>

      {/* Multi-select provider chips */}
      <div className="provider-chip-row" role="group" aria-label={pick(lang, 'Toggle providers', 'Lülita pakkujaid sisse ja välja')}>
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
                style={{ backgroundColor: isOn ? pair.color : '#c9c3b8' }}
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

      <div className="figure-plate">
        <div className="legend-strip">
          {isCompareMode ? (
            <>
              <span className="legend-item">
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4" fill="#1d4e89" />
                </svg>
                Light (+0 mõtlemist)
              </span>
              <span className="legend-item">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <circle cx="7" cy="7" r="4.5" fill="#7baac2" stroke="#161616" strokeWidth="1" />
                </svg>
                Medium (+2.5k väljundit)
              </span>
              <span className="legend-item">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <circle cx="7" cy="7" r="5" fill="#ffffff" stroke="#161616" strokeWidth="2.2" />
                </svg>
                High (+9k väljundit)
              </span>
            </>
          ) : (
            <>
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
                  Vahetase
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
            </>
          )}
          <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-secondary)' }}>
            {pick(
              lang,
              'Hover any point to compare all 3 reasoning effort levels.',
              'Liigu hiirega punkti peale, et näha kõiki 3 mõtlemisastet.'
            )}
          </span>
        </div>

        <div className="chart-wrapper">
          <svg
            className="pareto-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="Filtreeritav limiidikulu ja mõtlemisastme võrdlusgraafik"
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
                    fontSize={12}
                    fill="#4a463f"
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
                    fontSize={12}
                    fill="#4a463f"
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
              stroke="#161616"
              strokeWidth={1.2}
            />

            <text
              x={pad.left + 8}
              y={pad.top + 14}
              fontFamily="Newsreader, Georgia, serif"
              fontStyle="italic"
              fontSize={13.5}
              fill="#4a463f"
            >
              ↖ {pick(lang, 'Lasts longer & higher score', 'Pikem limiit & kõrge võimekus')}
            </text>

            {/* COMPARE L/M/H MODE: horizontal effort span bars */}
            {isCompareMode &&
              visiblePairs.map(({ pair, heavy, mids, sweet }) => {
                const modelsToSpan = [
                  { model: heavy, role: 'heavy' as const },
                  { model: sweet, role: 'sweet' as const },
                  ...(showMidTiers && activeCount <= 2
                    ? mids.map((m) => ({ model: m, role: 'mid' as const }))
                    : []),
                ].filter(
                  (item, idx, arr) =>
                    arr.findIndex((a) => a.model.id === item.model.id) === idx
                );

                const isDimmed = hoveredProvider !== null && hoveredProvider !== pair.provider;
                const isFocused = hoveredProvider === pair.provider;

                return (
                  <g
                    key={pair.provider}
                    style={{ opacity: isDimmed ? 0.14 : 1, transition: 'opacity 0.16s ease' }}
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
                      const tL = estimateTurnsForEffort(model, 'light');
                      const tH = estimateTurnsForEffort(model, 'high');
                      const showTag = showSavingsLabels || isFocused;

                      return (
                        <g key={`${pair.provider}-${model.id}`}>
                          <line
                            x1={xL}
                            y1={py}
                            x2={xH}
                            y2={py}
                            stroke={pair.color}
                            strokeWidth={role === 'heavy' ? 2.4 : 2.8}
                            strokeOpacity={0.7}
                          />
                          {/* Light dot */}
                          <circle
                            cx={xL}
                            cy={py}
                            r={4.2}
                            fill={pair.color}
                            className="chart-point"
                            onMouseEnter={(e) => {
                              setHoveredProvider(pair.provider);
                              setHovered({ model, providerLabel: pair.label, role, x: e.clientX, y: e.clientY });
                            }}
                            onMouseMove={(e) =>
                              setHovered({ model, providerLabel: pair.label, role, x: e.clientX, y: e.clientY })
                            }
                            onMouseLeave={() => {
                              setHovered(null);
                              setHoveredProvider(null);
                            }}
                          />
                          {/* Medium ringed dot */}
                          <circle
                            cx={xM}
                            cy={py}
                            r={4.8}
                            fill="#ffffff"
                            stroke={pair.color}
                            strokeWidth={2}
                            className="chart-point"
                            onMouseEnter={(e) => {
                              setHoveredProvider(pair.provider);
                              setHovered({ model, providerLabel: pair.label, role, x: e.clientX, y: e.clientY });
                            }}
                            onMouseMove={(e) =>
                              setHovered({ model, providerLabel: pair.label, role, x: e.clientX, y: e.clientY })
                            }
                            onMouseLeave={() => {
                              setHovered(null);
                              setHoveredProvider(null);
                            }}
                          />
                          {/* High bold ring */}
                          <circle
                            cx={xH}
                            cy={py}
                            r={5.8}
                            fill="#ffffff"
                            stroke="#161616"
                            strokeWidth={2.2}
                            className="chart-point"
                            onMouseEnter={(e) => {
                              setHoveredProvider(pair.provider);
                              setHovered({ model, providerLabel: pair.label, role, x: e.clientX, y: e.clientY });
                            }}
                            onMouseMove={(e) =>
                              setHovered({ model, providerLabel: pair.label, role, x: e.clientX, y: e.clientY })
                            }
                            onMouseLeave={() => {
                              setHovered(null);
                              setHoveredProvider(null);
                            }}
                          />
                          <text
                            x={xL - 9}
                            y={py + 4}
                            textAnchor="end"
                            fontFamily="IBM Plex Sans, sans-serif"
                            fontSize={12}
                            fontWeight={role === 'sweet' ? 700 : 600}
                            fill={pair.color}
                            stroke="#ffffff"
                            strokeWidth={3}
                            paintOrder="stroke"
                            pointerEvents="none"
                          >
                            {model.name}
                          </text>
                          {showTag && tL && tH && (
                            <text
                              x={xH + 10}
                              y={py + 4}
                              textAnchor="start"
                              fontFamily="IBM Plex Mono, monospace"
                              fontSize={11.5}
                              fontWeight={600}
                              fill="#4a463f"
                              stroke="#ffffff"
                              strokeWidth={3}
                              paintOrder="stroke"
                              pointerEvents="none"
                            >
                              {xMetric === 'turns'
                                ? `~${tL}→~${tH}`
                                : `${(rH / rL).toFixed(1)}×`}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })}

            {/* SINGLE EFFORT MODE (Light / Medium / High) */}
            {!isCompareMode &&
              visiblePairs.map(({ pair, heavy, mids, sweet, canArrow, burnRatio, yDiff }) => {
                const isDimmed = hoveredProvider !== null && hoveredProvider !== pair.provider;
                const isFocused = hoveredProvider === pair.provider;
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
                const mx = (sx + ex) / 2;
                const my = (sy + ey) / 2;

                const showSavings =
                  canArrow && burnRatio !== null && yDiff !== null && (showSavingsLabels || isFocused);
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
                        y={
                          my +
                          (pair.provider === 'anthropic' ||
                          pair.provider === 'glm' ||
                          pair.provider === 'meta'
                            ? 18
                            : -13)
                        }
                        textAnchor="middle"
                        fontFamily="IBM Plex Mono, monospace"
                        fontSize={11.5}
                        fontWeight={700}
                        fill={pair.color}
                        stroke="#ffffff"
                        strokeWidth={3.5}
                        paintOrder="stroke"
                        pointerEvents="none"
                      >
                        {burnRatio >= 10 ? Math.round(burnRatio) : burnRatio.toFixed(1)}×{' '}
                        {xMetric === 'price'
                          ? pick(lang, 'cheaper', 'odavam')
                          : pick(lang, 'slower burn', 'aeglasem kulu')}{' '}
                        (
                        {yDiff >= 0 ? `+${yDiff.toFixed(1)}` : yDiff.toFixed(1)}
                        {yMetric === 'eki' ? '%' : ''})
                      </text>
                    )}

                    {showMidTiers &&
                      mids.map((m, idx) => {
                        const rMid = getXRate(m, activeEffort);
                        if (!rMid) return null;
                        const mxp = xScale(rMid);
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
                                fontSize={11.5}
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
                            fontSize={12}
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
                      fontSize={12}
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

            {/* China spotlight standalone models (in single-effort mode) */}
            {!isCompareMode &&
              spotlightModels.map(({ model, org, color }) => {
                const rVal = getXRate(model, activeEffort);
                if (!rVal) return null;
                const isDimmed = hoveredProvider !== null && hoveredProvider !== model.id;
                const cx = xScale(rVal);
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
                      fontSize={12}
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
              fontSize={12.5}
              fontWeight={600}
              fill="#4a463f"
            >
              {xAxisTitle}
            </text>
            <text
              transform={`translate(16 ${pad.top + plotH / 2}) rotate(-90)`}
              textAnchor="middle"
              fontFamily="IBM Plex Sans, sans-serif"
              fontSize={12.5}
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
            Mõtlemistokenid loetakse väljundiks: <strong>Light +0</strong> ·{' '}
            <strong>Medium +2.5k</strong> · <strong>High +9k</strong> tokenit (3k sisend + 1k nähtav
            väljund). Y-telg jääb ametlikuks ECI/EKI skooriks.
          </span>
          <span>
            Näidatakse <strong>{visiblePairs.length}</strong> pakkujat · Videomudel{' '}
            <strong>Muse Video 2</strong> ($0.08/sek) on Joonisel 2.
          </span>
        </div>
      </div>

      {hovered && (
        <div
          className="floating-tooltip"
          style={{
            left: Math.min(window.innerWidth - 315, hovered.x + 16),
            top: Math.max(12, Math.min(window.innerHeight - 280, hovered.y - 16)),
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
            <span className="tt-key">API segahind (3:1)</span>
            <span className="tt-val">{formatPrice(hovered.model.blendedPricePer1M)} / 1M</span>
            <span className="tt-key">Light (+0 mõtl.)</span>
            <span className="tt-val">
              {formatBurnSpeed(computeEffortBurnRate(hovered.model, 'light'))} · ~
              {estimateTurnsForEffort(hovered.model, 'light') ?? '—'}/5h
            </span>
            <span className="tt-key">Medium (+2.5k)</span>
            <span className="tt-val">
              {formatBurnSpeed(computeEffortBurnRate(hovered.model, 'medium'))} · ~
              {estimateTurnsForEffort(hovered.model, 'medium') ?? '—'}/5h
            </span>
            <span className="tt-key">High (+9k mõtl.)</span>
            <span className="tt-val" style={{ color: '#e6c681' }}>
              {formatBurnSpeed(computeEffortBurnRate(hovered.model, 'high'))} · ~
              {estimateTurnsForEffort(hovered.model, 'high') ?? '—'}/5h
            </span>
          </div>
          <div className="tt-hint">
            {pick(lang, 'Tier:', 'Režiim:')}{' '}
            {localizeBurnTier(burnTierLabel(computeEffortBurnRate(hovered.model, activeEffort)).text, lang)}
          </div>
        </div>
      )}
    </section>
  );
};
