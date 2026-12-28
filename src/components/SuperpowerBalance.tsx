import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ModelRecord, RegionBloc } from '../types/llm';
import {
  BLOC_COLORS,
  BLOC_TEXT_COLORS,
  computeFrontierRaceTimeline,
  computeSuperpowerSummaries,
  getBlocShortCode,
} from '../utils/analytics';
import { type Lang, pick } from '../i18n/lang';
import { formatPrice, scrollToSection } from '../utils/format';

interface SuperpowerBalanceProps {
  lang: Lang;
  models: ModelRecord[];
  activeBlocFilter: 'all' | Exclude<RegionBloc, 'Unattributed'>;
  onBlocFilterChange: (bloc: 'all' | Exclude<RegionBloc, 'Unattributed'>) => void;
  onSelectModel: (id: string) => void;
}

function blocDisplayName(bloc: RegionBloc, lang: Lang): string {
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
    default:
      return bloc;
  }
}

export const SuperpowerBalance: React.FC<SuperpowerBalanceProps> = ({
  lang,
  models,
  activeBlocFilter,
  onBlocFilterChange,
  onSelectModel,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  const [isTimelineFocusActive, setIsTimelineFocusActive] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(max-width: 640px)').matches)
  );
  const periodRefs = useRef<Array<SVGRectElement | null>>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 640px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const summary = useMemo(() => computeSuperpowerSummaries(models, lang), [models, lang]);
  const timeline = useMemo(() => computeFrontierRaceTimeline(models), [models]);

  const activeBlocs = summary.blocs.filter((b) =>
    ['USA', 'China', 'EU / Europe'].includes(b.bloc)
  );
  const tailBlocs = summary.blocs.filter(
    (b) => !['USA', 'China', 'EU / Europe'].includes(b.bloc)
  );

  const usa = summary.blocs.find((b) => b.bloc === 'USA');
  const china = summary.blocs.find((b) => b.bloc === 'China');
  const eu = summary.blocs.find((b) => b.bloc === 'EU / Europe');

  const W = isMobile ? 360 : 980;
  const H = isMobile ? 256 : 316;
  const pad = isMobile
    ? { top: 18, right: 16, bottom: 38, left: 40 }
    : { top: 26, right: 176, bottom: 54, left: 54 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const { minY, maxY, yTicks } = useMemo(() => {
    const vals: number[] = [];
    for (const pt of timeline) {
      if (pt.usa !== null) vals.push(pt.usa);
      if (pt.china !== null) vals.push(pt.china);
      if (pt.eu !== null) vals.push(pt.eu);
      if (pt.uae !== null) vals.push(pt.uae);
    }
    const lo = Math.floor((Math.min(100, ...(vals.length ? vals : [100])) - 3) / 10) * 10;
    const hi = Math.ceil((Math.max(175, ...(vals.length ? vals : [175])) + 4) / 10) * 10;
    const ticks: number[] = [];
    for (let v = lo; v <= hi; v += 15) ticks.push(v);
    return { minY: lo, maxY: hi, yTicks: ticks };
  }, [timeline]);

  const xPos = (idx: number) =>
    timeline.length > 1
      ? pad.left + (idx / (timeline.length - 1)) * plotW
      : pad.left + plotW / 2;

  const yPos = (val: number) =>
    pad.top + plotH - ((val - minY) / (maxY - minY || 1)) * plotH;

  const seriesMeta = [
    {
      key: 'usa' as const,
      label: 'USA',
      color: BLOC_COLORS.USA,
      textColor: BLOC_TEXT_COLORS.USA,
      dashed: false,
    },
    {
      key: 'china' as const,
      label: pick(lang, 'China', 'Hiina'),
      color: BLOC_COLORS.China,
      textColor: BLOC_TEXT_COLORS.China,
      dashed: false,
    },
    {
      key: 'eu' as const,
      label: pick(lang, 'EU / Europe', 'EL / Euroopa'),
      color: BLOC_COLORS['EU / Europe'],
      textColor: BLOC_TEXT_COLORS['EU / Europe'],
      dashed: false,
    },
    {
      key: 'uae' as const,
      label: pick(lang, 'UAE / RoW', 'AÜE / muu'),
      color: BLOC_COLORS['UAE & RoW'],
      textColor: BLOC_TEXT_COLORS['UAE & RoW'],
      dashed: true,
    },
  ];

  const makePath = (key: 'usa' | 'china' | 'eu' | 'uae') => {
    const segs: string[] = [];
    timeline.forEach((pt, i) => {
      const v = pt[key];
      if (v === null) return;
      segs.push(`${segs.length === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(v).toFixed(1)}`);
    });
    return segs.join(' ');
  };

  const endLabels = useMemo(() => {
    const lastIdx = timeline.length - 1;
    if (lastIdx < 0) return [];
    const last = timeline[lastIdx];
    const raw = seriesMeta
      .map((s) => {
        const val = last[s.key];
        if (val === null) return null;
        return {
          key: s.key,
          label: s.label,
          val,
          textColor: s.textColor,
          y: yPos(val),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.y - b.y);

    const minGap = 22;
    for (let i = 1; i < raw.length; i += 1) {
      if (raw[i].y - raw[i - 1].y < minGap) {
        raw[i].y = raw[i - 1].y + minGap;
      }
    }
    return raw;
  }, [timeline, minY, maxY, lang, isMobile]);

  const activeIdx = hoveredIdx ?? pinnedIdx ?? timeline.length - 1;
  const activePt = timeline[activeIdx];
  const priceRatio =
    usa?.medianPrice && china?.medianPrice && china.medianPrice > 0
      ? usa.medianPrice / china.medianPrice
      : null;

  const headingText =
    summary.indiaCount === 0 && summary.russiaCount === 0
      ? lang === 'en'
        ? `USA and China produce ${summary.usChinaSharePct.toFixed(0)}% of audited frontier LLMs. Europe relies on one lab while Russia and India remain absent.`
        : `USA ja Hiina toodavad ${summary.usChinaSharePct.toFixed(0)}% auditeeritud tipp-LLM-idest. Euroopa tugineb ühele laborile ning Venemaa ja India puuduvad.`
      : lang === 'en'
        ? `USA and China produce ${summary.usChinaSharePct.toFixed(0)}% of audited frontier LLMs (India: ${summary.indiaCount}, Russia: ${summary.russiaCount}).`
        : `USA ja Hiina toodavad ${summary.usChinaSharePct.toFixed(0)}% auditeeritud tipp-LLM-idest (India: ${summary.indiaCount}, Venemaa: ${summary.russiaCount}).`;

  return (
    <section
      className="editorial-section"
      id="superpowers-section"
      aria-labelledby="superpowers-heading"
    >
      <div className="section-head-row">
        <span className="gate-code-tag">02</span>
        <h2 id="superpowers-heading" className="h2-title">
          {headingText}
        </h2>
      </div>
      <p className="section-subtitle">
        {lang === 'en' ? (
          <>
            Of <strong>{summary.attributedTotal}</strong> country-attributed models in Epoch AI ECI (
            {summary.unattributedCount} legacy models unattributed), the frontier is a two-power race
            with opposite strategies: US labs keep{' '}
            <strong>{usa ? (100 - usa.openSharePct).toFixed(0) : '—'}%</strong> closed-weight at
            premium prices, while China releases{' '}
            <strong>{china ? china.openSharePct.toFixed(0) : '—'}%</strong> open-weight
            {priceRatio ? ` at a ${priceRatio.toFixed(1)}× lower median API price` : ''}.
          </>
        ) : (
          <>
            <strong>{summary.attributedTotal}</strong> riigiga seotud Epoch AI ECI mudelist (
            {summary.unattributedCount} vanemat mudelit märkimata) on tipptase kahe suurriigi
            võidujooks: USA laborid hoiavad{' '}
            <strong>{usa ? (100 - usa.openSharePct).toFixed(0) : '—'}%</strong> suletud kaaludega,
            Hiina avaldab <strong>{china ? china.openSharePct.toFixed(0) : '—'}%</strong> avatuna
            {priceRatio ? ` ja ${priceRatio.toFixed(1)}× madalama mediaanhinnaga` : ''}.
          </>
        )}
      </p>

      {/* Panel A: Frontier Race Timeline inside crisp white plate */}
      <div className="figure-plate">
        <div className="race-panel-head">
          <div>
            <div className="h3-title">
              {pick(
                lang,
                'Peak Capability Over Time (Cumulative Max ECI)',
                'Tippvõimekus ajas (kumulatiivne max ECI)'
              )}
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
              {pick(
                lang,
                'Highest-scoring audited model released by each bloc through each half-year.',
                'Iga bloki parima skooriga auditeeritud mudel poolaasta lõikes.'
              )}
            </div>
          </div>
          {activePt && (
            <div className="race-readout mono" aria-live="polite">
              <span className="race-readout-period">{activePt.period}</span>
              {activePt.usa !== null && (
                <span style={{ color: BLOC_TEXT_COLORS.USA }}>USA {activePt.usa.toFixed(1)}</span>
              )}
              {activePt.china !== null && (
                <span style={{ color: BLOC_TEXT_COLORS.China }}>
                  {pick(lang, 'CN', 'Hiina')} {activePt.china.toFixed(1)}
                </span>
              )}
              {activePt.eu !== null && (
                <span style={{ color: BLOC_TEXT_COLORS['EU / Europe'] }}>
                  {pick(lang, 'EU', 'EL')} {activePt.eu.toFixed(1)}
                </span>
              )}
              {activePt.usaMinusChina !== null && (
                <span className="race-gap-pill">
                  {pick(lang, 'gap:', 'vahe:')} +{activePt.usaMinusChina.toFixed(1)}
                </span>
              )}
              {pinnedIdx !== null && (
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ padding: '1px 7px', minHeight: 24, fontSize: 11 }}
                  onClick={() => setPinnedIdx(null)}
                >
                  {pick(lang, 'Pinned ×', 'Kinnitatud ×')}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Compact inline legend for mobile 360px SVG — zero horizontal scroll (F10) */}
        {isMobile && (
          <div className="race-mobile-legend" aria-label={pick(lang, 'Timeline series legend', 'Ajajoone legend')}>
            {endLabels.map((lbl) => (
              <span key={lbl.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: lbl.textColor }}>
                <span
                  aria-hidden="true"
                  style={{
                    display: 'inline-block',
                    width: 12,
                    height: 3,
                    background: seriesMeta.find((s) => s.key === lbl.key)?.color ?? lbl.textColor,
                  }}
                />
                <span>{lbl.label}</span>
                <span className="mono">{lbl.val.toFixed(1)}</span>
              </span>
            ))}
          </div>
        )}

        <div className="chart-wrapper" style={{ marginTop: 8 }}>
          <svg
            className="race-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="group"
            aria-label={pick(
              lang,
              'Line chart comparing peak Epoch Capabilities Index of USA, China, EU/Europe, and UAE from 2023 to late 2026',
              'Joon-graafik USA, Hiina, EL-i ja AÜE tippvõimekuse (ECI) võrdlusega aastatel 2023–2026'
            )}
            onMouseLeave={() => setHoveredIdx(null)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setIsTimelineFocusActive(false);
                setHoveredIdx(null);
              }
            }}
          >
            {yTicks.map((v) => {
              const py = yPos(v);
              return (
                <g key={v}>
                  <line
                    x1={pad.left}
                    y1={py}
                    x2={W - pad.right}
                    y2={py}
                    stroke="#e3e6ea"
                    strokeWidth={1.2}
                  />
                  <text
                    x={pad.left - (isMobile ? 6 : 10)}
                    y={py + 4}
                    textAnchor="end"
                    fontFamily="Chivo Mono, monospace"
                    fontSize={isMobile ? 11.5 : 13.5}
                    fontWeight={600}
                    fill="#111214"
                  >
                    {v}
                  </text>
                </g>
              );
            })}

            {timeline.map((pt, i) => {
              const px = xPos(i);
              const isHov = hoveredIdx === i;
              const isPinned = pinnedIdx === i;
              const isFocused = isTimelineFocusActive && focusedIdx === i;
              const activeTabIdx = focusedIdx ?? timeline.length - 1;
              const colW = timeline.length > 1 ? plotW / (timeline.length - 1) : plotW;
              // Clamp hit & focus rectangle inside plot boundaries [pad.left, W - pad.right] (F11)
              const rectX = Math.max(pad.left, px - colW / 2);
              const rectRight = Math.min(W - pad.right, px + colW / 2);
              const rectW = Math.max(12, rectRight - rectX);
              const shortPeriod = pt.period.replace(/^20/, '').replace('-', '');
              return (
                <g key={pt.period}>
                  {(isHov || isPinned || isFocused) && (
                    <line
                      x1={px}
                      y1={pad.top}
                      x2={px}
                      y2={pad.top + plotH}
                      stroke={isFocused ? '#0057b8' : isPinned ? '#111214' : '#8f969e'}
                      strokeWidth={isFocused || isPinned ? 2 : 1.2}
                      strokeDasharray={isFocused || isPinned ? undefined : '3 3'}
                    />
                  )}
                  <text
                    x={px}
                    y={pad.top + plotH + (isMobile ? 18 : 22)}
                    textAnchor="middle"
                    fontFamily="Chivo Mono, monospace"
                    fontSize={isMobile ? 11.5 : 13.5}
                    fontWeight={isHov || isPinned || isFocused ? 700 : 600}
                    fill={isHov || isPinned || isFocused ? '#111214' : '#3d4248'}
                  >
                    {isMobile ? shortPeriod : pt.period}
                  </text>
                  <rect
                    ref={(el) => {
                      periodRefs.current[i] = el;
                    }}
                    className="race-period-hit"
                    x={rectX}
                    y={pad.top}
                    width={rectW}
                    height={plotH}
                    fill="transparent"
                    stroke={isFocused ? '#0057b8' : 'none'}
                    strokeWidth={isFocused ? 2 : 0}
                    tabIndex={i === activeTabIdx ? 0 : -1}
                    role="button"
                    aria-pressed={isPinned}
                    aria-label={`${pt.period}: USA ${pt.usa?.toFixed(1) ?? '—'}, ${pick(lang, 'China', 'Hiina')} ${pt.china?.toFixed(1) ?? '—'}, ${pick(lang, 'EU', 'EL')} ${pt.eu?.toFixed(1) ?? '—'}`}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onFocus={() => {
                      setFocusedIdx(i);
                      setIsTimelineFocusActive(true);
                      setHoveredIdx(i);
                    }}
                    onBlur={() => setHoveredIdx(null)}
                    onClick={() => setPinnedIdx((prev) => (prev === i ? null : i))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPinnedIdx((prev) => (prev === i ? null : i));
                      } else if (e.key === 'Escape') {
                        setPinnedIdx(null);
                        setHoveredIdx(null);
                      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        const next = (i + 1) % timeline.length;
                        setFocusedIdx(next);
                        periodRefs.current[next]?.focus();
                      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                        e.preventDefault();
                        const prev = (i - 1 + timeline.length) % timeline.length;
                        setFocusedIdx(prev);
                        periodRefs.current[prev]?.focus();
                      } else if (e.key === 'Home') {
                        e.preventDefault();
                        setFocusedIdx(0);
                        periodRefs.current[0]?.focus();
                      } else if (e.key === 'End') {
                        e.preventDefault();
                        const last = timeline.length - 1;
                        setFocusedIdx(last);
                        periodRefs.current[last]?.focus();
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  />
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

            {seriesMeta.map((s) => (
              <path
                key={s.key}
                d={makePath(s.key)}
                fill="none"
                stroke={s.color}
                strokeWidth={s.dashed ? 1.6 : 2.5}
                strokeDasharray={s.dashed ? '5 4' : undefined}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}

            {seriesMeta.map((s) =>
              timeline.map((pt, i) => {
                const v = pt[s.key];
                if (v === null) return null;
                const isHov = hoveredIdx === i;
                return (
                  <circle
                    key={`${s.key}-${pt.period}`}
                    cx={xPos(i)}
                    cy={yPos(v)}
                    r={isHov ? 5 : 3.2}
                    fill={s.color}
                    stroke="#ffffff"
                    strokeWidth={1.4}
                    pointerEvents="none"
                  />
                );
              })
            )}

            {!isMobile && endLabels.map((lbl) => (
              <text
                key={lbl.key}
                x={W - pad.right + 12}
                y={lbl.y + 4}
                fontFamily="Archivo, sans-serif"
                fontSize={13.5}
                fontWeight={700}
                fill={lbl.textColor}
              >
                {lbl.label}{' '}
                <tspan fontFamily="Chivo Mono, monospace" fontSize={13.5} fontWeight={600}>
                  {lbl.val.toFixed(1)}
                </tspan>
              </text>
            ))}

            {!isMobile && (
              <text
                x={pad.left + 8}
                y={H - 8}
                fontFamily="Chivo Mono, monospace"
                fontSize={13.5}
                fill="#3d4248"
              >
                {pick(
                  lang,
                  `Audited global ECI presence — India: ${summary.indiaCount} models · Russia: ${summary.russiaCount} models`,
                  `Auditeeritud ECI esindatus — India: ${summary.indiaCount} mudelit · Venemaa: ${summary.russiaCount} mudelit`
                )}
              </text>
            )}
          </svg>
        </div>

        {isMobile && (
          <div className="chart-footnote" style={{ marginTop: 6 }}>
            <span className="mono">
              {pick(
                lang,
                `Audited global ECI — India: ${summary.indiaCount} · Russia: ${summary.russiaCount}`,
                `Auditeeritud ECI — India: ${summary.indiaCount} · Venemaa: ${summary.russiaCount}`
              )}
            </span>
          </div>
        )}

        {activePt && (
          <div className="race-footnote">
            <span>
              <strong>
                {activePt.period} {pick(lang, 'leaders', 'liidrid')}:
              </strong>{' '}
              {activePt.usaModel ? `USA: ${activePt.usaModel}` : 'USA: —'} ·{' '}
              {activePt.chinaModel
                ? `${pick(lang, 'China', 'Hiina')}: ${activePt.chinaModel}`
                : `${pick(lang, 'China', 'Hiina')}: —`}{' '}
              ·{' '}
              {activePt.euModel
                ? `${pick(lang, 'EU', 'EL')}: ${activePt.euModel}`
                : `${pick(lang, 'EU', 'EL')}: —`}
            </span>
            {eu?.hasJointModel && (
              <span>
                {pick(
                  lang,
                  'EU peak includes Franco-US joint model (Mistral AI + Nvidia).',
                  'EL tipp sisaldab Prantsusmaa–USA ühismudelit (Mistral AI + Nvidia).'
                )}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Asymmetric Tier 1: Active Powers (explicit sibling buttons, no nested interactive container) */}
      <div
        className="superpower-active-grid"
        role="list"
        aria-label={pick(lang, 'Active AI power comparison', 'Aktiivsete suurriikide võrdlus')}
      >
        {activeBlocs.map((b) => {
          const isActiveFilter = activeBlocFilter === b.bloc;
          const textColor = BLOC_TEXT_COLORS[b.bloc];
          const displayBloc = blocDisplayName(b.bloc, lang);
          return (
            <article
              key={b.bloc}
              role="listitem"
              className={`bloc-column ${isActiveFilter ? 'active-filter' : ''}`}
            >
              <div className="bloc-card-head">
                <div>
                  <span className="bloc-code mono">
                    {getBlocShortCode(b.bloc, lang)}
                  </span>
                  <h3 className="h3-title" style={{ display: 'inline', marginLeft: 8 }}>
                    {displayBloc}
                  </h3>
                </div>
                <span className="mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                  {b.count} {pick(lang, 'models', 'mudelit')} ({b.sharePct.toFixed(0)}%)
                </span>
              </div>

              <div className="bloc-stats-row">
                <div>
                  <div className="bloc-stat-label">{pick(lang, 'Peak ECI', 'Tipp-ECI')}</div>
                  <div className="bloc-stat-big mono" style={{ color: textColor }}>
                    {b.topModel ? b.topModel.eci.toFixed(1) : '—'}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="bloc-stat-label">
                    {pick(lang, 'Median $/1M', 'Mediaan $/1M')}
                  </div>
                  <div className="bloc-stat-med mono">{formatPrice(b.medianPrice)}</div>
                </div>
              </div>

              <div className="bloc-actions-row">
                <button
                  type="button"
                  className={`btn btn-sm ${isActiveFilter ? 'btn-primary' : ''}`}
                  aria-pressed={isActiveFilter}
                  onClick={() => {
                    onBlocFilterChange(isActiveFilter ? 'all' : b.bloc);
                    scrollToSection('pareto-section');
                  }}
                >
                  {isActiveFilter
                    ? pick(lang, 'Clear 01 Pareto filter', 'Eemalda 01 Pareto filter')
                    : pick(lang, `Filter 01 Pareto: ${displayBloc} ↑`, `Filtreeri 01 Pareto: ${displayBloc} ↑`)}
                </button>

                {b.topModel && (
                  <button
                    type="button"
                    className="bloc-flagship-btn"
                    onClick={() => {
                      onSelectModel(b.topModel!.id);
                      scrollToSection('matrix-section');
                    }}
                  >
                    {pick(lang, 'Flagship:', 'Tipp:')} <strong>{b.topModel.name}</strong> →
                  </button>
                )}
              </div>

              <div className="weight-split-wrap">
                <div className="weight-split-labels mono">
                  <span style={{ color: 'var(--accent-open-deep)' }}>
                    {b.openSharePct.toFixed(0)}% {pick(lang, 'open', 'avatud')}
                  </span>
                  <span style={{ color: 'var(--accent-closed-deep)' }}>
                    {(100 - b.openSharePct).toFixed(0)}% {pick(lang, 'closed', 'suletud')}
                  </span>
                </div>
                <div className="weight-split-bar" aria-hidden="true">
                  <div className="weight-split-open" style={{ width: `${b.openSharePct}%` }} />
                  <div
                    className="weight-split-closed"
                    style={{ width: `${100 - b.openSharePct}%` }}
                  />
                </div>
              </div>

              <p className="bloc-note">{b.note}</p>
              <div className="bloc-orgs">
                {b.topOrgs.join(' · ')}
                {isActiveFilter && (
                  <span style={{ color: 'var(--accent-signal-ink)', fontWeight: 600 }}>
                    {' '}
                    · {pick(lang, 'Active filter', 'Aktiivne filter')}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Asymmetric Tier 2: Legacy & Zero-Presence Frontier Strip */}
      <div
        className="superpower-absent-strip"
        role="list"
        aria-label={pick(lang, 'Legacy and absent powers', 'Varasemad ja puuduvad suurriigid')}
      >
        {tailBlocs.map((b) => (
          <div
            key={b.bloc}
            className={`absent-row ${b.count === 0 ? 'zero-presence' : ''}`}
            role="listitem"
          >
            <div className="absent-row-top">
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700 }}>
                {blocDisplayName(b.bloc, lang)}
              </strong>
              <span className={`badge ${b.count === 0 ? 'badge-neutral' : 'badge-amber'}`}>
                {b.count === 0
                  ? pick(lang, '0 ECI models', '0 ECI mudelit')
                  : pick(
                      lang,
                      `${b.count} legacy · ECI ${b.topModel?.eci.toFixed(1) ?? '—'}`,
                      `${b.count} vanemat · ECI ${b.topModel?.eci.toFixed(1) ?? '—'}`
                    )}
              </span>
            </div>
            <p className="absent-row-note">{b.note}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
