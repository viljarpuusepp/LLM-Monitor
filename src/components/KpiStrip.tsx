import React from 'react';
import type { DatasetCounts, StoryMetrics } from '../types/llm';
import { formatDateShort, formatPrice } from '../utils/format';

interface KpiStripProps {
  metrics: StoryMetrics;
  counts: DatasetCounts;
  latestReleaseDate: string | null;
  usaSharePct: number;
  chinaSharePct: number;
  euSharePct: number;
}

export const KpiStrip: React.FC<KpiStripProps> = ({
  metrics,
  counts,
  latestReleaseDate,
  usaSharePct,
  chinaSharePct,
  euSharePct,
}) => {
  const leader = metrics.frontierLeader;
  const openVal = metrics.topOpenValue;

  return (
    <section className="kpi-ledger" aria-label="Key headline metrics">
      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker navy" aria-hidden="true" />
          <span>Frontier Leader (ECI)</span>
        </div>
        <div className="kpi-value">{leader ? leader.eci.toFixed(1) : '—'}</div>
        <div className="kpi-sub">
          {leader ? (
            <>
              <strong>{leader.name}</strong> ({leader.organization}) at{' '}
              <span className="mono">{formatPrice(leader.blendedPricePer1M)}</span>/1M blended
            </>
          ) : (
            'No frontier data available'
          )}
        </div>
      </div>

      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker vermilion" aria-hidden="true" />
          <span>Open-Weight Efficiency</span>
        </div>
        <div className="kpi-value">
          {metrics.openShareOfFrontierPct > 0
            ? `${metrics.openShareOfFrontierPct.toFixed(1)}%`
            : '—'}
        </div>
        <div className="kpi-sub">
          {openVal ? (
            <>
              of peak ECI by <strong>{openVal.name}</strong>,{' '}
              <span className="mono">
                {metrics.costSavingsMultiplier >= 10
                  ? `${Math.round(metrics.costSavingsMultiplier)}×`
                  : `${metrics.costSavingsMultiplier.toFixed(1)}×`}
              </span>{' '}
              cheaper ({metrics.costSavingsPct.toFixed(1)}% less)
            </>
          ) : (
            'Open-weight benchmark comparison'
          )}
        </div>
      </div>

      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker ink" aria-hidden="true" />
          <span>Global Output Share</span>
        </div>
        <div className="kpi-value">{(usaSharePct + chinaSharePct).toFixed(0)}%</div>
        <div className="kpi-sub">
          from USA ({usaSharePct.toFixed(0)}%) &amp; China ({chinaSharePct.toFixed(0)}%). EU{' '}
          {euSharePct.toFixed(0)}%, Russia/India 0% ({counts.pricedBenchmarked}/
          {counts.totalBenchmarked} priced)
        </div>
      </div>

      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker ochre" aria-hidden="true" />
          <span>New Releases (30d)</span>
        </div>
        <div className="kpi-value">+{metrics.newLast30Days}</div>
        <div className="kpi-sub">
          latest audited <strong>{formatDateShort(latestReleaseDate)}</strong>;{' '}
          <span className="mono">{counts.unbenchmarkedNewReleases}</span> live awaiting ECI
        </div>
      </div>
    </section>
  );
};
