import React from 'react';
import type {
  ModelRecord,
  PriceMetric,
  RegionBloc,
  StoryMetrics,
  WeightType,
} from '../types/llm';
import { getModelPrice } from '../utils/analytics';
import { type Lang, pick } from '../i18n/lang';
import { formatDateShort, formatPrice, scrollToSection } from '../utils/format';

interface KpiStripProps {
  lang: Lang;
  metrics: StoryMetrics;
  latestReleaseDate: string | null;
  usaSharePct: number;
  chinaSharePct: number;
  euSharePct: number;
  indiaCount: number;
  russiaCount: number;
  yAxisMetric: 'eci' | 'eki';
  weightFilter: 'all' | WeightType;
  blocFilter: 'all' | Exclude<RegionBloc, 'Unattributed'>;
  priceMetric: PriceMetric;
  isFiltered: boolean;
  filterScopeTags: string[];
  efficiencyCompareNote: string | null;
  activeLeader: ModelRecord | null;
  activeOpenBest: ModelRecord | null;
  activeOpenSharePct: number;
  activeCostMultiple: number;
  activeBlocCount: number | null;
  activeBlocTotalInView: number;
  activeBlocSharePct: number | null;
  activeParetoCount: number;
  activeAttributedCount: number;
  activeUsaSharePct: number | null;
  activeChinaSharePct: number | null;
  activeEuSharePct: number | null;
  pendingCount: number;
  paretoTop: ModelRecord[];
  selectedModelId: string | null;
  onSelectModel: (id: string) => void;
  onResetFilters: () => void;
  onOpenMatrix: () => void;
}

function blocShortLabel(bloc: Exclude<RegionBloc, 'Unattributed'>, lang: Lang): string {
  if (lang === 'en') {
    if (bloc === 'EU / Europe') return 'EU';
    return bloc;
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

export const KpiStrip: React.FC<KpiStripProps> = ({
  lang,
  metrics,
  latestReleaseDate,
  usaSharePct,
  chinaSharePct,
  euSharePct,
  indiaCount,
  russiaCount,
  yAxisMetric,
  weightFilter,
  blocFilter,
  priceMetric,
  isFiltered,
  filterScopeTags,
  efficiencyCompareNote,
  activeLeader,
  activeOpenBest,
  activeOpenSharePct,
  activeCostMultiple,
  activeBlocCount,
  activeBlocTotalInView,
  activeBlocSharePct,
  activeParetoCount,
  activeAttributedCount,
  activeUsaSharePct,
  activeChinaSharePct,
  activeEuSharePct,
  pendingCount,
  paretoTop,
  selectedModelId,
  onSelectModel,
  onResetFilters,
  onOpenMatrix,
}) => {
  const leader = activeLeader;
  const openVal = activeOpenBest;
  const scoreFor = (m: ModelRecord | null): string => {
    if (!m) return '—';
    if (yAxisMetric === 'eki') {
      const v = m.benchmarks.eki_et;
      return v !== null && v !== undefined ? `${v.toFixed(1)}%` : '—';
    }
    return m.eci.toFixed(1);
  };

  const mult =
    activeCostMultiple >= 10
      ? `${Math.round(activeCostMultiple)}×`
      : activeCostMultiple > 0
        ? `${activeCostMultiple.toFixed(1)}×`
        : '—';

  const absentNote =
    indiaCount === 0 && russiaCount === 0
      ? pick(lang, 'RU/IN 0', 'Venemaa/India 0')
      : pick(lang, `IN ${indiaCount} · RU ${russiaCount}`, `India ${indiaCount} · Venemaa ${russiaCount}`);

  const showOpenVsClosed = weightFilter !== 'closed' && Boolean(openVal);

  const stat3Value = (() => {
    if (blocFilter !== 'all') {
      return activeBlocTotalInView > 0 && activeBlocSharePct !== null
        ? `${activeBlocSharePct.toFixed(0)}%`
        : '—';
    }
    if (isFiltered) {
      return activeAttributedCount > 0 &&
        activeUsaSharePct !== null &&
        activeChinaSharePct !== null
        ? `${(activeUsaSharePct + activeChinaSharePct).toFixed(0)}%`
        : '—';
    }
    return `${(usaSharePct + chinaSharePct).toFixed(0)}%`;
  })();

  const stat3Caption = (() => {
    if (blocFilter !== 'all') {
      if (activeBlocTotalInView === 0) {
        return pick(lang, '0 attributed models in view', 'Vaates 0 riigiga mudelit');
      }
      return pick(
        lang,
        `${activeBlocCount ?? 0} of ${activeBlocTotalInView} in view · Global USA ${usaSharePct.toFixed(0)}% · China ${chinaSharePct.toFixed(0)}%`,
        `${activeBlocCount ?? 0} / ${activeBlocTotalInView} vaates · Kokku USA ${usaSharePct.toFixed(0)}% · Hiina ${chinaSharePct.toFixed(0)}%`
      );
    }
    if (isFiltered) {
      if (activeAttributedCount === 0 || activeUsaSharePct === null || activeChinaSharePct === null) {
        return pick(lang, '0 attributed models in view', 'Vaates 0 riigiga mudelit');
      }
      return pick(
        lang,
        `USA ${activeUsaSharePct.toFixed(0)}% · CN ${activeChinaSharePct.toFixed(0)}% · EU ${(activeEuSharePct ?? 0).toFixed(0)}% (in view)`,
        `USA ${activeUsaSharePct.toFixed(0)}% · Hiina ${activeChinaSharePct.toFixed(0)}% · EL ${(activeEuSharePct ?? 0).toFixed(0)}% (vaates)`
      );
    }
    return pick(
      lang,
      `USA ${usaSharePct.toFixed(0)}% · CN ${chinaSharePct.toFixed(0)}% · EU ${euSharePct.toFixed(0)}% · ${absentNote}`,
      `USA ${usaSharePct.toFixed(0)}% · Hiina ${chinaSharePct.toFixed(0)}% · EL ${euSharePct.toFixed(0)}% · ${absentNote}`
    );
  })();

  return (
    <aside
      className="hero-side-board"
      aria-label={pick(lang, 'Key telemetry & Pareto board', 'Põhinäitajad ja Pareto tabel')}
    >
      {isFiltered && (
        <div className="rail-filter-badge" role="status" aria-live="polite">
          <span className="mono" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {pick(lang, 'FILTERED:', 'FILTER:')} {filterScopeTags.join(' · ')}
          </span>
          <button
            type="button"
            className="rail-reset-btn"
            onClick={onResetFilters}
          >
            {pick(lang, 'Reset', 'Lähtesta')}
          </button>
        </div>
      )}

      <button
        type="button"
        className={`side-stat-block yellow-lead ${leader && selectedModelId === leader.id ? 'active-stat' : ''}`}
        disabled={!leader}
        aria-pressed={Boolean(leader && selectedModelId === leader.id)}
        onClick={() => {
          if (leader) onSelectModel(leader.id);
        }}
      >
        <span className="side-stat-head">
          <span className="side-stat-tag">
            {yAxisMetric === 'eki'
              ? pick(lang, 'Peak EKI Estonian', 'Tipp EKI eesti keel')
              : pick(lang, 'Peak Audited ECI', 'Tipp-ECI skoor')}
          </span>
          <span className="side-stat-cue" aria-hidden="true">
            {leader
              ? selectedModelId === leader.id
                ? pick(lang, 'Selected ×', 'Valitud ×')
                : pick(lang, 'Select', 'Vali')
              : ''}
          </span>
        </span>
        <span className="side-stat-num">{scoreFor(leader)}</span>
        <span className="side-stat-cap">
          {leader ? (
            <>
              <strong>{leader.name}</strong> ·{' '}
              <span className="mono">{formatPrice(getModelPrice(leader, priceMetric))}</span>/1M
            </>
          ) : (
            pick(lang, 'No matching models', 'Sobivaid mudeleid pole')
          )}
        </span>
      </button>

      <button
        type="button"
        className={`side-stat-block ${showOpenVsClosed && openVal && selectedModelId === openVal.id ? 'active-stat' : ''}`}
        disabled={!showOpenVsClosed || !openVal}
        aria-pressed={Boolean(showOpenVsClosed && openVal && selectedModelId === openVal.id)}
        onClick={() => {
          if (showOpenVsClosed && openVal) onSelectModel(openVal.id);
        }}
      >
        <span className="side-stat-head">
          <span className="side-stat-tag">
            {pick(lang, 'Open-Weight Efficiency', 'Avatud kaalude tõhusus')}
          </span>
          <span className="side-stat-cue" aria-hidden="true">
            {showOpenVsClosed && openVal
              ? selectedModelId === openVal.id
                ? pick(lang, 'Selected ×', 'Valitud ×')
                : pick(lang, 'Select', 'Vali')
              : ''}
          </span>
        </span>
        <span className="side-stat-num">
          {showOpenVsClosed && activeOpenSharePct > 0
            ? `${activeOpenSharePct.toFixed(1)}%`
            : '—'}
        </span>
        <span className="side-stat-cap">
          {showOpenVsClosed && openVal ? (
            <>
              <strong>{openVal.name}</strong> ·{' '}
              {activeCostMultiple >= 1.1
                ? `${mult} ${pick(lang, 'cheaper', 'odavam')}`
                : formatPrice(getModelPrice(openVal, priceMetric)) + '/1M'}
              {efficiencyCompareNote ? ` (${efficiencyCompareNote})` : ''}
            </>
          ) : (
            pick(lang, 'Closed-only filter active', 'Ainult suletud kaalud valitud')
          )}
        </span>
      </button>

      <button
        type="button"
        className="side-stat-block"
        onClick={() => scrollToSection('superpowers-section')}
      >
        <span className="side-stat-head">
          <span className="side-stat-tag">
            {blocFilter !== 'all'
              ? pick(
                  lang,
                  `${blocShortLabel(blocFilter, lang)} Frontier Share`,
                  `${blocShortLabel(blocFilter, lang)} osakaal`
                )
              : pick(lang, 'USA + China Share', 'USA + Hiina osakaal')}
          </span>
          <span className="side-stat-cue" aria-hidden="true">↓</span>
        </span>
        <span className="side-stat-num">{stat3Value}</span>
        <span className="side-stat-cap">{stat3Caption}</span>
      </button>

      <div className="pareto-board-list">
        <div className="board-list-head">
          <span>{pick(lang, 'Pareto Board', 'Pareto liidrid')}</span>
          <span className="mono" style={{ fontSize: 11.5 }}>
            {activeParetoCount > 0
              ? pick(
                  lang,
                  `Top ${Math.min(4, activeParetoCount)} of ${activeParetoCount}`,
                  `Tipp ${Math.min(4, activeParetoCount)} / ${activeParetoCount}`
                )
              : '0'}
          </span>
        </div>
        {paretoTop.slice(0, 4).map((m) => {
          const isSelected = selectedModelId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              className={`board-row-btn ${isSelected ? 'active' : ''}`}
              aria-pressed={isSelected}
              onClick={() => onSelectModel(m.id)}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {m.name}
              </span>
              <span className={`board-score-badge ${m.weightType}`}>
                {scoreFor(m)}
              </span>
            </button>
          );
        })}
        {paretoTop.length === 0 && (
          <div style={{ fontSize: 12, color: 'var(--ink-secondary)', padding: '6px 0' }}>
            {pick(lang, 'No Pareto models in current view.', 'Praeguses vaates Pareto mudeleid pole.')}
          </div>
        )}
        <button
          type="button"
          className="board-row-btn"
          style={{
            borderTop: '1.5px solid var(--sign-black)',
            borderBottom: 'none',
            color: 'var(--ink-secondary)',
            fontSize: 12,
          }}
          onClick={() => scrollToSection('radar-section')}
        >
          <span>
            {isFiltered ? pick(lang, 'All API · ', 'Kõik API · ') : ''}
            {formatDateShort(latestReleaseDate, lang)} · +{metrics.newLast30Days}{' '}
            {pick(lang, 'new', 'uut')}
          </span>
          <span className="mono" style={{ fontSize: 11.5 }}>
            {pendingCount} {pick(lang, 'pending', 'ootel')} →
          </span>
        </button>
      </div>

      <button
        type="button"
        className="side-board-cta"
        onClick={onOpenMatrix}
      >
        {pick(lang, 'Open Matrix & Benchmarks →', 'Ava maatriks ja testid →')}
      </button>
    </aside>
  );
};
