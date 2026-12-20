import React, { useMemo, useState } from 'react';
import type { ModelRecord, RegionBloc } from '../types/llm';
import {
  BLOC_COLORS,
  computeFrontierRaceTimeline,
  computeSuperpowerSummaries,
} from '../utils/analytics';
import { type Lang, pick } from '../i18n/lang';
import { formatPrice } from '../utils/format';

interface SuperpowerBalanceProps {
  lang: Lang;
  models: ModelRecord[];
  activeBlocFilter: 'all' | Exclude<RegionBloc, 'Unattributed'>;
  onBlocFilterChange: (bloc: 'all' | Exclude<RegionBloc, 'Unattributed'>) => void;
  onSelectModel: (id: string) => void;
}

export const SuperpowerBalance: React.FC<SuperpowerBalanceProps> = ({
  lang,
  models,
  activeBlocFilter,
  onBlocFilterChange,
  onSelectModel,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const summary = useMemo(() => computeSuperpowerSummaries(models), [models]);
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

  const W = 980;
  const H = 304;
  const pad = { top: 26, right: 170, bottom: 48, left: 50 };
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
    { key: 'usa' as const, label: 'USA', color: BLOC_COLORS.USA, dashed: false },
    { key: 'china' as const, label: 'China', color: BLOC_COLORS.China, dashed: false },
    { key: 'eu' as const, label: 'EU / Europe', color: BLOC_COLORS['EU / Europe'], dashed: false },
    { key: 'uae' as const, label: 'UAE / RoW', color: BLOC_COLORS['UAE & RoW'], dashed: true },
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
          color: s.color,
          y: yPos(val),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.y - b.y);

    const minGap = 20;
    for (let i = 1; i < raw.length; i += 1) {
      if (raw[i].y - raw[i - 1].y < minGap) {
        raw[i].y = raw[i - 1].y + minGap;
      }
    }
    return raw;
  }, [timeline, minY, maxY]);

  const activePt = hoveredIdx !== null ? timeline[hoveredIdx] : timeline[timeline.length - 1];
  const priceRatio =
    usa?.medianPrice && china?.medianPrice && china.medianPrice > 0
      ? usa.medianPrice / china.medianPrice
      : null;

  return (
    <section
      className="editorial-section"
      id="superpowers-section"
      aria-labelledby="superpowers-heading"
    >
      <div className="eyebrow">
        {pick(lang, 'Fig. 2 / Geopolitical Frontier', 'Joonis 2 / Geopoliitiline jõuvahekord')}
      </div>
      <h2 id="superpowers-heading" className="h2-title" style={{ marginTop: 6 }}>
        {lang === 'en'
          ? `USA and China produce ${summary.usChinaSharePct.toFixed(0)}% of audited frontier LLMs. Europe relies on one lab while Russia and India remain absent.`
          : `USA ja Hiina toodavad ${summary.usChinaSharePct.toFixed(0)}% auditeeritud tipp-LLM-idest. Euroopa tugineb ühele laborile ning Venemaa ja India puuduvad.`}
      </h2>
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
              {pick(lang, 'Peak Capability Over Time (Cumulative Max ECI)', 'Tippvõimekus ajas (kumulatiivne max ECI)')}
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              {pick(lang, 'Highest-scoring audited model released by each bloc through each half-year.', 'Iga bloki parima skooriga auditeeritud mudel poolaasta lõikes.')}
            </div>
          </div>
          {activePt && (
            <div className="race-readout mono">
              <span className="race-readout-period">{activePt.period}</span>
              {activePt.usa !== null && (
                <span style={{ color: BLOC_COLORS.USA }}>USA {activePt.usa.toFixed(1)}</span>
              )}
              {activePt.china !== null && (
                <span style={{ color: BLOC_COLORS.China }}>CN {activePt.china.toFixed(1)}</span>
              )}
              {activePt.eu !== null && (
                <span style={{ color: BLOC_COLORS['EU / Europe'] }}>
                  EU {activePt.eu.toFixed(1)}
                </span>
              )}
              {activePt.usaMinusChina !== null && (
                <span className="race-gap-pill">
                  gap: +{activePt.usaMinusChina.toFixed(1)}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="chart-wrapper" style={{ marginTop: 8 }}>
          <svg
            className="race-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="Line chart comparing peak Epoch Capabilities Index of USA, China, EU/Europe, and UAE from 2023 to late 2026"
            onMouseLeave={() => setHoveredIdx(null)}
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
                    {v}
                  </text>
                </g>
              );
            })}

            {timeline.map((pt, i) => {
              const px = xPos(i);
              const isHov = hoveredIdx === i;
              const colW = timeline.length > 1 ? plotW / (timeline.length - 1) : plotW;
              return (
                <g key={pt.period}>
                  {isHov && (
                    <line
                      x1={px}
                      y1={pad.top}
                      x2={px}
                      y2={pad.top + plotH}
                      stroke="#b9b1a2"
                      strokeWidth={1.2}
                      strokeDasharray="3 3"
                    />
                  )}
                  <text
                    x={px}
                    y={pad.top + plotH + 22}
                    textAnchor="middle"
                    fontFamily="IBM Plex Mono, monospace"
                    fontSize={10.5}
                    fontWeight={isHov ? 700 : 500}
                    fill={isHov ? '#161616' : '#736d63'}
                  >
                    {pt.period}
                  </text>
                  <rect
                    x={px - colW / 2}
                    y={pad.top}
                    width={colW}
                    height={plotH}
                    fill="transparent"
                    onMouseEnter={() => setHoveredIdx(i)}
                    style={{ cursor: 'crosshair' }}
                  />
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

            {endLabels.map((lbl) => (
              <text
                key={lbl.key}
                x={W - pad.right + 12}
                y={lbl.y + 4}
                fontFamily="IBM Plex Sans, sans-serif"
                fontSize={12}
                fontWeight={600}
                fill={lbl.color}
              >
                {lbl.label}{' '}
                <tspan fontFamily="IBM Plex Mono, monospace" fontSize={11} fontWeight={600}>
                  {lbl.val.toFixed(1)}
                </tspan>
              </text>
            ))}

            <text
              x={pad.left + 8}
              y={H - 8}
              fontFamily="IBM Plex Mono, monospace"
              fontSize={10}
              fill="#736d63"
            >
              {pick(
                lang,
                'Audited global ECI presence — India: 0 models · Russia: 0 models (not plotted)',
                'Auditeeritud ECI esindatus — India: 0 mudelit · Venemaa: 0 mudelit (ei kuvata joonel)'
              )}
            </text>
          </svg>
        </div>

        {activePt && (
          <div className="race-footnote">
            <span>
              <strong>{activePt.period} {pick(lang, 'leaders', 'liidrid')}:</strong>{' '}
              {activePt.usaModel ? `USA: ${activePt.usaModel}` : 'USA: —'} ·{' '}
              {activePt.chinaModel ? `${pick(lang, 'China', 'Hiina')}: ${activePt.chinaModel}` : `${pick(lang, 'China', 'Hiina')}: —`} ·{' '}
              {activePt.euModel ? `${pick(lang, 'EU', 'EL')}: ${activePt.euModel}` : `${pick(lang, 'EU', 'EL')}: —`}
            </span>
            {eu?.hasJointModel && (
              <span>
                {pick(lang, 'EU peak includes Franco-US joint model (Mistral AI + Nvidia).', 'EL tipp sisaldab Prantsusmaa–USA ühismudelit (Mistral AI + Nvidia).')}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Asymmetric Tier 1: Active Powers (3 hairline-divided columns) */}
      <div className="superpower-active-grid" role="list" aria-label="Active AI power comparison">
        {activeBlocs.map((b) => {
          const isActiveFilter = activeBlocFilter === b.bloc;
          return (
            <article
              key={b.bloc}
              role="listitem"
              className={`bloc-column ${isActiveFilter ? 'active-filter' : ''}`}
              onClick={() => {
                onBlocFilterChange(isActiveFilter ? 'all' : b.bloc);
                document.getElementById('pareto-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              title={`Click to filter Fig. 1 to ${b.bloc} models`}
            >
              <div className="bloc-card-head">
                <div>
                  <span className="bloc-code mono" style={{ color: b.color }}>
                    {b.shortCode}
                  </span>
                  <h3 className="h3-title" style={{ display: 'inline', marginLeft: 8 }}>
                    {b.bloc}
                  </h3>
                </div>
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                  {b.count} {pick(lang, 'models', 'mudelit')} ({b.sharePct.toFixed(0)}%)
                </span>
              </div>

              <div className="bloc-stats-row">
                <div>
                  <div className="bloc-stat-label">Peak ECI</div>
                  <div className="bloc-stat-big mono" style={{ color: b.color }}>
                    {b.topModel ? b.topModel.eci.toFixed(1) : '—'}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="bloc-stat-label">Median $/1M</div>
                  <div className="bloc-stat-med mono">{formatPrice(b.medianPrice)}</div>
                </div>
              </div>

              {b.topModel && (
                <button
                  type="button"
                  className="bloc-flagship-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectModel(b.topModel!.id);
                    document
                      .getElementById('matrix-section')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  Flagship: <strong>{b.topModel.name}</strong> →
                </button>
              )}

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
                    · Active filter
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Asymmetric Tier 2: Legacy & Zero-Presence Frontier Strip */}
      <div className="superpower-absent-strip" role="list" aria-label="Legacy and absent powers">
        {tailBlocs.map((b) => (
          <div key={b.bloc} className="absent-row" role="listitem">
            <div className="absent-row-top">
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: 14.5 }}>
                {b.bloc}
              </strong>
              <span className={`badge ${b.count === 0 ? 'badge-neutral' : 'badge-amber'}`}>
                {b.count === 0
                  ? '0 ECI models'
                  : `${b.count} legacy · ECI ${b.topModel?.eci.toFixed(1) ?? '—'}`}
              </span>
            </div>
            <p className="absent-row-note">{b.note}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
