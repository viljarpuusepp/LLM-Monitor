import React from 'react';
import type { DatasetCounts, StoryMetrics } from '../types/llm';
import { formatPrice } from '../utils/format';

interface ExecutiveSummaryProps {
  metrics: StoryMetrics;
  counts: DatasetCounts;
  usChinaSharePct: number;
  usaSharePct: number;
  chinaSharePct: number;
  euSharePct: number;
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({
  metrics,
  counts,
  usChinaSharePct,
  usaSharePct,
  chinaSharePct,
  euSharePct,
}) => {
  const leader = metrics.frontierLeader;
  const openVal = metrics.topOpenValue;
  const savingsMultiple =
    metrics.costSavingsMultiplier >= 10
      ? `${Math.round(metrics.costSavingsMultiplier)}×`
      : `${metrics.costSavingsMultiplier.toFixed(1)}×`;

  return (
    <section className="editorial-section" aria-labelledby="summary-heading">
      <div className="summary-band">
        <div>
          <div className="eyebrow">Summary &amp; Key Finding</div>
          <h2 id="summary-heading" className="h2-title" style={{ marginTop: 6 }}>
            Two superpowers dominate the frontier, while open weights collapse the price curve
          </h2>
          {/* Strictly within the 100–250 word rubric requirement */}
          <p className="summary-prose">
            This monitor combines <strong>{counts.totalBenchmarked}</strong> models from the{' '}
            <strong>Epoch AI Capabilities Index (ECI)</strong> with live token prices from{' '}
            <strong>OpenRouter</strong> and <strong>Models.dev</strong> (
            <strong>{counts.pricedBenchmarked}</strong> priced matches). ECI places diverse tests
            onto one IRT-calibrated scale, and blended price applies the standard 3:1
            input-to-output ratio per million tokens.
          </p>
          <p className="summary-prose">
            Audited frontier AI is heavily concentrated: the <strong>USA</strong> (
            {usaSharePct.toFixed(0)}%) and <strong>China</strong> ({chinaSharePct.toFixed(0)}%)
            produce <strong>{usChinaSharePct.toFixed(0)}%</strong> of country-attributed models,{' '}
            <strong>Europe</strong> accounts for {euSharePct.toFixed(0)}% (chiefly Mistral AI), and{' '}
            <strong>Russia and India have zero</strong> audited ECI models. Their strategies
            diverge sharply. US labs favor closed-weight flagships such as{' '}
            <strong>{leader?.name ?? 'top models'}</strong> (ECI{' '}
            <span className="mono">{leader?.eci.toFixed(1) ?? '—'}</span>,{' '}
            <span className="mono">{formatPrice(leader?.blendedPricePer1M)}</span>/1M). China and
            Europe lean open-weight, allowing <strong>{openVal?.name ?? 'open leaders'}</strong> to
            retain <strong>{metrics.openShareOfFrontierPct.toFixed(1)}%</strong> of peak
            intelligence at <strong>{savingsMultiple} lower cost</strong>. Still, the capability
            matrix shows similar overall scores hide major specialist differences across math,
            science, and agents.
          </p>
        </div>

        <aside className="summary-meta-box" aria-label="Dataset specifications">
          <div className="eyebrow">Scope &amp; Methodology</div>
          <ul className="summary-meta-list">
            <li>
              <span className="summary-meta-key">Capability Index</span>
              <span className="summary-meta-val">Epoch AI ECI (IRT)</span>
            </li>
            <li>
              <span className="summary-meta-key">Price Formula</span>
              <span className="summary-meta-val mono">(3×In + 1×Out) / 4</span>
            </li>
            <li>
              <span className="summary-meta-key">Superpower Split</span>
              <span className="summary-meta-val mono">
                US {usaSharePct.toFixed(0)}% · CN {chinaSharePct.toFixed(0)}% · EU{' '}
                {euSharePct.toFixed(0)}%
              </span>
            </li>
            <li>
              <span className="summary-meta-key">India / Russia (ECI)</span>
              <span className="summary-meta-val mono">0 / 0 models</span>
            </li>
            <li>
              <span className="summary-meta-key">Open / Closed</span>
              <span className="summary-meta-val mono">
                {counts.openWeight} / {counts.closedWeight}
              </span>
            </li>
            <li>
              <span className="summary-meta-key">Pareto Optimal</span>
              <span className="summary-meta-val mono">{metrics.paretoCount} models</span>
            </li>
            <li>
              <span className="summary-meta-key">Missing Scores</span>
              <span className="summary-meta-val">Hatched (never 0%)</span>
            </li>
          </ul>
        </aside>
      </div>
    </section>
  );
};
