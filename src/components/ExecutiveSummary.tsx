import React from 'react';
import type { DatasetCounts, StoryMetrics } from '../types/llm';
import { type Lang, pick } from '../i18n/lang';
import { formatPrice } from '../utils/format';

interface ExecutiveSummaryProps {
  lang: Lang;
  metrics: StoryMetrics;
  counts: DatasetCounts;
  usChinaSharePct: number;
  usaSharePct: number;
  chinaSharePct: number;
  euSharePct: number;
  indiaCount: number;
  russiaCount: number;
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({
  lang,
  metrics,
  counts,
  usChinaSharePct,
  usaSharePct,
  chinaSharePct,
  euSharePct,
  indiaCount,
  russiaCount,
}) => {
  const leader = metrics.frontierLeader;
  const openVal = metrics.topOpenValue;
  const savingsMultiple =
    metrics.costSavingsMultiplier >= 10
      ? `${Math.round(metrics.costSavingsMultiplier)}×`
      : `${metrics.costSavingsMultiplier.toFixed(1)}×`;

  const ruInClauseEn =
    russiaCount === 0 && indiaCount === 0
      ? 'Russia and India have zero audited ECI models'
      : `Russia has ${russiaCount} and India has ${indiaCount} audited ECI models`;
  const ruInClauseEt =
    russiaCount === 0 && indiaCount === 0
      ? 'Venemaal ja Indial on null ECI mudelit'
      : `Venemaal on ${russiaCount} ja Indial ${indiaCount} ECI mudelit`;

  return (
    <section
      className="editorial-section tinted-band"
      id="summary-section"
      aria-labelledby="summary-heading"
    >
      <div className="summary-band">
        <div>
          <h2 id="summary-heading" className="h2-title">
            {pick(
              lang,
              'Two superpowers dominate the frontier, while open weights collapse the price curve',
              'Kaks suurriiki valitsevad esirinna, kuid avatud kaalud murravad hinnakõvera'
            )}
          </h2>
          {lang === 'en' ? (
            <>
              <p className="summary-prose">
                This monitor combines <strong>{counts.totalBenchmarked}</strong> models from the{' '}
                <strong>Epoch AI Capabilities Index (ECI)</strong> with live token prices from{' '}
                <strong>OpenRouter</strong> and <strong>Models.dev</strong> (
                <strong>{counts.pricedBenchmarked}</strong> priced matches) plus Estonian language
                scores from <strong>EKI Mõõdupuu</strong>. ECI places diverse tests onto one
                IRT-calibrated scale (common difficulty scale), and blended price applies the
                standard 3:1 input-to-output ratio per million tokens.
              </p>
              <p className="summary-prose">
                Audited frontier AI is heavily concentrated: the <strong>USA</strong> (
                {usaSharePct.toFixed(0)}%) and <strong>China</strong> ({chinaSharePct.toFixed(0)}%)
                produce <strong>{usChinaSharePct.toFixed(0)}%</strong> of country-attributed models,{' '}
                <strong>Europe</strong> accounts for {euSharePct.toFixed(0)}% (chiefly Mistral AI),
                and <strong>{ruInClauseEn}</strong>. Their strategies diverge sharply. US labs favor
                closed-weight flagships such as <strong>{leader?.name ?? 'top models'}</strong> (ECI{' '}
                <span className="mono">{leader?.eci.toFixed(1) ?? '—'}</span>,{' '}
                <span className="mono">{formatPrice(leader?.blendedPricePer1M)}</span>/1M). China
                and Europe lean open-weight, allowing{' '}
                <strong>{openVal?.name ?? 'open leaders'}</strong> to retain{' '}
                <strong>{metrics.openShareOfFrontierPct.toFixed(1)}%</strong> of peak intelligence
                at <strong>{savingsMultiple} lower cost</strong>. Still, the capability matrix shows
                similar overall scores hide major differences across math, science, agents, and
                Estonian.
              </p>
            </>
          ) : (
            <>
              <p className="summary-prose">
                Vaatleja ühendab <strong>{counts.totalBenchmarked}</strong> mudelit{' '}
                <strong>Epoch AI Capabilities Index (ECI)</strong> andmestikust live-hindadega{' '}
                <strong>OpenRouterist</strong> ja <strong>Models.dev-ist</strong> (
                <strong>{counts.pricedBenchmarked}</strong> hinnastatud mudelit) ning lisab{' '}
                <strong>EKI mõõdupuu</strong> eesti keele skoorid. ECI koondab testid ühele
                IRT-raskusskaalale (ühine raskusastme skaala) ja segahind kasutab standardset 3:1
                sisendi-väljundi suhet miljoni tokeni kohta.
              </p>
              <p className="summary-prose">
                Auditeeritud tipp-AI on tugevalt koondunud: <strong>USA</strong> (
                {usaSharePct.toFixed(0)}%) ja <strong>Hiina</strong> ({chinaSharePct.toFixed(0)}%)
                toodavad <strong>{usChinaSharePct.toFixed(0)}%</strong> riigiga seotud mudelitest,{' '}
                <strong>Euroopa</strong> osa on {euSharePct.toFixed(0)}% (peamiselt Mistral AI) ning{' '}
                <strong>{ruInClauseEt}</strong>. USA laborid eelistavad suletud tippmudeleid nagu{' '}
                <strong>{leader?.name ?? 'tippmudel'}</strong> (ECI{' '}
                <span className="mono">{leader?.eci.toFixed(1) ?? '—'}</span>,{' '}
                <span className="mono">{formatPrice(leader?.blendedPricePer1M)}</span>/1M). Hiina ja
                Euroopa panustavad avatud kaaludele: <strong>{openVal?.name ?? 'liider'}</strong>{' '}
                säilitab <strong>{metrics.openShareOfFrontierPct.toFixed(1)}%</strong> tipu
                tasemest <strong>{savingsMultiple} odavamalt</strong>. Maatriks näitab siiski suuri
                erinevusi matemaatika, teaduse, agentide ja eesti keele lõikes.
              </p>
            </>
          )}
        </div>

        <aside
          className="summary-meta-box"
          aria-label={pick(lang, 'Dataset specifications', 'Andmestiku parameetrid')}
        >
          <div className="section-head-row" style={{ marginBottom: 4 }}>
            <span className="gate-code-tag yellow">
              {pick(lang, 'SCOPE', 'ULATUS')}
            </span>
            <strong style={{ fontSize: 13.5 }}>
              {pick(lang, 'Methodology', 'Metoodika')}
            </strong>
          </div>
          <ul className="summary-meta-list">
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'Capability Index', 'Võimekusindeks')}
              </span>
              <span className="summary-meta-val">Epoch AI ECI (IRT)</span>
            </li>
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'Price Formula', 'Hinnavalem')}
              </span>
              <span className="summary-meta-val mono">
                {pick(lang, '(3×In + 1×Out) / 4', '(3×sisend + 1×väljund) / 4')}
              </span>
            </li>
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'Priced Coverage', 'Hinnastatud mudeleid')}
              </span>
              <span className="summary-meta-val mono">
                {counts.pricedBenchmarked} / {counts.totalBenchmarked}
              </span>
            </li>
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'Open / Closed', 'Avatud / suletud')}
              </span>
              <span className="summary-meta-val mono">
                {counts.openWeight} / {counts.closedWeight}
              </span>
            </li>
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'Pareto Optimal', 'Pareto-optimaalseid')}
              </span>
              <span className="summary-meta-val mono">
                {metrics.paretoCount} {pick(lang, 'models', 'mudelit')}
              </span>
            </li>
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'Missing Scores', 'Puuduvad testid')}
              </span>
              <span className="summary-meta-val">
                {pick(lang, 'Hatched (never 0%)', 'Viirutatud (≠ 0%)')}
              </span>
            </li>
          </ul>
        </aside>
      </div>
    </section>
  );
};
