import React from 'react';
import type { DatasetCounts, StoryMetrics } from '../types/llm';
import { type Lang, pick } from '../i18n/lang';
import { formatDateShort, formatPrice, scrollToSection } from '../utils/format';

interface KpiStripProps {
  lang: Lang;
  metrics: StoryMetrics;
  counts: DatasetCounts;
  latestReleaseDate: string | null;
  usaSharePct: number;
  chinaSharePct: number;
  euSharePct: number;
  indiaCount: number;
  russiaCount: number;
  onSelectModel: (id: string) => void;
}

export const KpiStrip: React.FC<KpiStripProps> = ({
  lang,
  metrics,
  counts,
  latestReleaseDate,
  usaSharePct,
  chinaSharePct,
  euSharePct,
  indiaCount,
  russiaCount,
  onSelectModel,
}) => {
  const leader = metrics.frontierLeader;
  const openVal = metrics.topOpenValue;
  const mult =
    metrics.costSavingsMultiplier >= 10
      ? `${Math.round(metrics.costSavingsMultiplier)}×`
      : `${metrics.costSavingsMultiplier.toFixed(1)}×`;

  const absentNoteEn =
    indiaCount === 0 && russiaCount === 0
      ? 'Russia & India: 0 models'
      : `India: ${indiaCount} · Russia: ${russiaCount}`;
  const absentNoteEt =
    indiaCount === 0 && russiaCount === 0
      ? 'Venemaa & India: 0 mudelit'
      : `India: ${indiaCount} · Venemaa: ${russiaCount}`;

  return (
    <section className="kpi-ledger" aria-label={pick(lang, 'Key headline metrics', 'Põhinäitajad')}>
      <div className="kpi-cell">
        <button
          type="button"
          className="kpi-cell-btn"
          onClick={() => {
            if (leader) onSelectModel(leader.id);
            scrollToSection('pareto-section');
          }}
        >
          <span className="kpi-cell-label">
            <span className="kpi-marker navy" aria-hidden="true" />
            <span>{pick(lang, 'Frontier Leader (ECI)', 'Tippmudel (ECI)')}</span>
          </span>
          <span className="kpi-value">{leader ? leader.eci.toFixed(1) : '—'}</span>
          <span className="kpi-sub">
            {leader ? (
              <>
                <strong>{leader.name}</strong> ({leader.organization}){' '}
                {pick(lang, 'at', 'hinnaga')}{' '}
                <span className="mono">{formatPrice(leader.blendedPricePer1M)}</span>/1M{' '}
                {pick(lang, 'blended', 'segahind')}
              </>
            ) : (
              pick(lang, 'No frontier data available', 'Andmed puuduvad')
            )}
          </span>
        </button>
      </div>

      <div className="kpi-cell">
        <button
          type="button"
          className="kpi-cell-btn"
          onClick={() => {
            if (openVal) onSelectModel(openVal.id);
            scrollToSection('pareto-section');
          }}
        >
          <span className="kpi-cell-label">
            <span className="kpi-marker vermilion" aria-hidden="true" />
            <span>{pick(lang, 'Open-Weight Efficiency', 'Avatud kaalude tõhusus')}</span>
          </span>
          <span className="kpi-value">
            {metrics.openShareOfFrontierPct > 0
              ? `${metrics.openShareOfFrontierPct.toFixed(1)}%`
              : '—'}
          </span>
          <span className="kpi-sub">
            {openVal ? (
              <>
                {pick(lang, 'of peak ECI by', 'tipu ECI-st mudeliga')}{' '}
                <strong>{openVal.name}</strong>, <span className="mono">{mult}</span>{' '}
                {pick(
                  lang,
                  `cheaper (${metrics.costSavingsPct.toFixed(1)}% less)`,
                  `odavam (${metrics.costSavingsPct.toFixed(1)}% vähem)`
                )}
              </>
            ) : (
              pick(lang, 'Open-weight benchmark comparison', 'Avatud mudelite võrdlus')
            )}
          </span>
        </button>
      </div>

      <div className="kpi-cell">
        <button
          type="button"
          className="kpi-cell-btn"
          onClick={() => scrollToSection('superpowers-section')}
        >
          <span className="kpi-cell-label">
            <span className="kpi-marker ink" aria-hidden="true" />
            <span>{pick(lang, 'Global Output Share', 'Globaalne osakaal')}</span>
          </span>
          <span className="kpi-value">{(usaSharePct + chinaSharePct).toFixed(0)}%</span>
          <span className="kpi-sub">
            {pick(
              lang,
              `USA ${usaSharePct.toFixed(0)}% · China ${chinaSharePct.toFixed(0)}% · EU ${euSharePct.toFixed(0)}%. ${absentNoteEn}.`,
              `USA ${usaSharePct.toFixed(0)}% · Hiina ${chinaSharePct.toFixed(0)}% · EL ${euSharePct.toFixed(0)}%. ${absentNoteEt}.`
            )}
          </span>
        </button>
      </div>

      <div className="kpi-cell">
        <button
          type="button"
          className="kpi-cell-btn"
          onClick={() => scrollToSection('radar-section')}
        >
          <span className="kpi-cell-label">
            <span className="kpi-marker ochre" aria-hidden="true" />
            <span>{pick(lang, 'New Releases (30d)', 'Uued mudelid (30p)')}</span>
          </span>
          <span className="kpi-value">+{metrics.newLast30Days}</span>
          <span className="kpi-sub">
            {pick(lang, 'latest audited', 'viimane auditeeritud')}{' '}
            <strong>{formatDateShort(latestReleaseDate, lang)}</strong>;{' '}
            <span className="mono">{counts.unbenchmarkedNewReleases}</span>{' '}
            {pick(lang, 'live awaiting ECI', 'API-s ECI ootel')}
          </span>
        </button>
      </div>
    </section>
  );
};
