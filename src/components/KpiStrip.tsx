import React from 'react';
import type { DatasetCounts, StoryMetrics } from '../types/llm';
import { type Lang, pick } from '../i18n/lang';
import { formatDateShort, formatPrice } from '../utils/format';

interface KpiStripProps {
  lang: Lang;
  metrics: StoryMetrics;
  counts: DatasetCounts;
  latestReleaseDate: string | null;
  usaSharePct: number;
  chinaSharePct: number;
  euSharePct: number;
}

export const KpiStrip: React.FC<KpiStripProps> = ({
  lang,
  metrics,
  counts,
  latestReleaseDate,
  usaSharePct,
  chinaSharePct,
  euSharePct,
}) => {
  const leader = metrics.frontierLeader;
  const openVal = metrics.topOpenValue;
  const mult =
    metrics.costSavingsMultiplier >= 10
      ? `${Math.round(metrics.costSavingsMultiplier)}×`
      : `${metrics.costSavingsMultiplier.toFixed(1)}×`;

  return (
    <section className="kpi-ledger" aria-label={pick(lang, 'Key headline metrics', 'Põhinäitajad')}>
      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker navy" aria-hidden="true" />
          <span>{pick(lang, 'Frontier Leader (ECI)', 'Tippmudel (ECI)')}</span>
        </div>
        <div className="kpi-value">{leader ? leader.eci.toFixed(1) : '—'}</div>
        <div className="kpi-sub">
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
        </div>
      </div>

      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker vermilion" aria-hidden="true" />
          <span>{pick(lang, 'Open-Weight Efficiency', 'Avatud kaalude tõhusus')}</span>
        </div>
        <div className="kpi-value">
          {metrics.openShareOfFrontierPct > 0
            ? `${metrics.openShareOfFrontierPct.toFixed(1)}%`
            : '—'}
        </div>
        <div className="kpi-sub">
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
        </div>
      </div>

      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker ink" aria-hidden="true" />
          <span>{pick(lang, 'Global Output Share', 'Globaalne osakaal')}</span>
        </div>
        <div className="kpi-value">{(usaSharePct + chinaSharePct).toFixed(0)}%</div>
        <div className="kpi-sub">
          {pick(
            lang,
            `from USA (${usaSharePct.toFixed(0)}%) & China (${chinaSharePct.toFixed(0)}%). EU ${euSharePct.toFixed(0)}%, Russia/India 0% (${counts.pricedBenchmarked}/${counts.totalBenchmarked} priced)`,
            `USA (${usaSharePct.toFixed(0)}%) ja Hiina (${chinaSharePct.toFixed(0)}%). EL ${euSharePct.toFixed(0)}%, RU/IN 0% (${counts.pricedBenchmarked}/${counts.totalBenchmarked} hinnastatud)`
          )}
        </div>
      </div>

      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker ochre" aria-hidden="true" />
          <span>{pick(lang, 'New Releases (30d)', 'Uued mudelid (30p)')}</span>
        </div>
        <div className="kpi-value">+{metrics.newLast30Days}</div>
        <div className="kpi-sub">
          {pick(lang, 'latest audited', 'viimane auditeeritud')}{' '}
          <strong>{formatDateShort(latestReleaseDate)}</strong>;{' '}
          <span className="mono">{counts.unbenchmarkedNewReleases}</span>{' '}
          {pick(lang, 'live awaiting ECI', 'API-s ECI ootel')}
        </div>
      </div>
    </section>
  );
};
