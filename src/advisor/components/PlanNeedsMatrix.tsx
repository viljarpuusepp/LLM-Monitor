import React, { useEffect, useMemo, useState } from 'react';
import { type Lang, pick } from '../../i18n/lang';
import type { ModelRecord } from '../../types/llm';
import {
  estimateTurnsPerWindow,
  findModelByName,
  type FocusedProviderFilter,
  formatBurnSpeed,
  getEffectivePrice,
  isChinaProvider,
  NEED_COLUMNS,
  type NeedKey,
  type PlanTierFilter,
  SUBSCRIPTION_PLANS,
  type SubscriptionPlan,
} from '../data/plans';
import { localizePlan, NEED_LABELS_EN } from '../data/planTranslations';

interface PlanNeedsMatrixProps {
  lang: Lang;
  isStudent: boolean;
  models: ModelRecord[];
  onFocusProvider: (p: FocusedProviderFilter) => void;
}

type SortKey = 'price' | 'name' | NeedKey;

const RAMP_COLORS = ['#f3f1ec', '#d5e4eb', '#7baac2', '#143a52'];

function styleForScore(score: number): { bg: string; color: string; label: string } {
  if (score >= 4) return { bg: '#143a52', color: '#ffffff', label: 'Väga hea' };
  if (score === 3) return { bg: '#7baac2', color: '#161616', label: 'Hea' };
  if (score === 2) return { bg: '#d5e4eb', color: '#161616', label: 'Piiratud' };
  return { bg: '#f3f1ec', color: '#4a463f', label: 'Nõrk' };
}

export const PlanNeedsMatrix: React.FC<PlanNeedsMatrixProps> = ({
  lang,
  isStudent,
  models,
  onFocusProvider,
}) => {
  const [tierFilter, setTierFilter] = useState<PlanTierFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('price');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('gemini-edu-eu');

  // Exclude EDU plans and the EDU column whenever user switches to regular mode (Tavakasutaja)
  const visibleBasePlans = useMemo(
    () => (isStudent ? SUBSCRIPTION_PLANS : SUBSCRIPTION_PLANS.filter((p) => p.tierGroup !== 'edu')),
    [isStudent]
  );

  const visibleColumns = useMemo(
    () => (isStudent ? NEED_COLUMNS : NEED_COLUMNS.filter((c) => c.key !== 'eduPrivacy')),
    [isStudent]
  );

  useEffect(() => {
    if (!isStudent) {
      if (tierFilter === 'edu') setTierFilter('all');
      if (sortKey === 'eduPrivacy') {
        setSortKey('price');
        setSortDir('asc');
      }
    }
  }, [isStudent, tierFilter, sortKey]);

  const filteredPlans = useMemo(() => {
    const base = visibleBasePlans.filter((p) => {
      if (tierFilter === 'all') return true;
      if (tierFilter === 'edu') return p.eduAvailability !== 'none';
      if (tierFilter === 'free') return getEffectivePrice(p, isStudent) === 0;
      if (tierFilter === 'china') return isChinaProvider(p.provider);
      return p.tierGroup === tierFilter;
    });

    const copy = [...base];
    copy.sort((a, b) => {
      if (sortKey === 'name') {
        return sortDir === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
      }
      if (sortKey === 'price') {
        const pa = getEffectivePrice(a, isStudent) ?? 999;
        const pb = getEffectivePrice(b, isStudent) ?? 999;
        return sortDir === 'asc' ? pa - pb : pb - pa;
      }
      const sa = a.scores[sortKey];
      const sb = b.scores[sortKey];
      return sortDir === 'asc' ? sa - sb : sb - sa;
    });
    return copy;
  }, [visibleBasePlans, tierFilter, sortKey, sortDir, isStudent]);

  // Ensure detail drawer never shows an excluded EDU plan when in Tavakasutaja mode
  const selectedPlan: SubscriptionPlan | null =
    visibleBasePlans.find((p) => p.id === selectedPlanId) ?? filteredPlans[0] ?? null;

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'price' || key === 'name' ? 'asc' : 'desc');
    }
  };

  const tierButtons: Array<[PlanTierFilter, string]> = isStudent
    ? [
        ['all', `${pick(lang, 'All', 'Kõik')} (${visibleBasePlans.length})`],
        ['free', pick(lang, 'Free / EDU $0', 'Tasuta / EDU $0')],
        ['edu', pick(lang, 'EDU Options', 'EDU valikud')],
        ['paid-20', pick(lang, '$4–$30/mo', '$4–$30/kuu')],
        ['china', pick(lang, 'Chinese Models', 'Hiina mudelid')],
        ['heavy-api', pick(lang, 'Heavy / API', 'Raske / API')],
      ]
    : [
        ['all', `${pick(lang, 'All', 'Kõik')} (${visibleBasePlans.length})`],
        ['free', pick(lang, 'Free ($0)', 'Tasuta ($0)')],
        ['paid-20', pick(lang, '$4–$30/mo', '$4–$30/kuu')],
        ['china', pick(lang, 'Chinese Models', 'Hiina mudelid')],
        ['heavy-api', pick(lang, 'Heavy / API', 'Raske / API')],
      ];

  const selLoc = selectedPlan ? localizePlan(selectedPlan, lang) : null;

  return (
    <section className="editorial-section" id="plan-matrix" aria-labelledby="plan-matrix-heading">
      <div className="eyebrow">
        {pick(lang, 'Fig. 2 / Plans × Needs Matrix', 'Joonis 2 / Pakettide × Vajaduste Maatriks')}
      </div>
      <h2 id="plan-matrix-heading" className="h2-title" style={{ marginTop: 6 }}>
        {pick(
          lang,
          `No single plan wins all ${visibleColumns.length} categories`,
          `Ükski üksik pakett ei võida kõigis ${visibleColumns.length} kategoorias`
        )}
      </h2>
      <p className="section-subtitle">
        {lang === 'en' ? (
          <>
            Compare {visibleBasePlans.length} {isStudent ? 'free, EDU, and paid' : 'free and paid'}{' '}
            plans (including <strong>Meta Muse Free / Power</strong> for video and images). Click any
            row to inspect terms and quota-saving advice.
          </>
        ) : (
          <>
            Võrdle {visibleBasePlans.length}{' '}
            {isStudent ? 'tasuta, EDU ja tasulist' : 'tasuta ja tasulist'} paketti (sh{' '}
            <strong>Meta Muse Free / Power</strong> video ja pildi jaoks). Klõpsa real, et näha
            täpseid tingimusi ja limiidisoovitust.
          </>
        )}
      </p>

      <div className="controls-bar" role="region" aria-label={pick(lang, 'Plan filters', 'Pakettide filter')}>
        <div className="control-group">
          <span className="control-label">{pick(lang, 'Tier', 'Paketitüüp')}</span>
          <div className="segmented">
            {tierButtons.map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${tierFilter === k ? 'active' : ''}`}
                onClick={() => setTierFilter(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="figure-plate-flush">
        <div className="matrix-scroll">
          <table className="matrix-table">
            <thead>
              <tr>
                <th
                  className={`col-model ${sortKey === 'name' ? 'sorted' : ''}`}
                  aria-sort={sortKey === 'name' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <button
                    type="button"
                    className="th-sort-btn"
                    onClick={() => handleSort('name')}
                  >
                    {pick(lang, 'Plan / Provider', 'Pakett / Pakkuja')}
                    {sortKey === 'name' && (
                      <span className="th-sort-ind" aria-hidden="true">{sortDir === 'asc' ? '▲' : '▼'}</span>
                    )}
                    <span className="th-domain">{pick(lang, 'Click for details', 'Klõpsa detailideks')}</span>
                  </button>
                </th>
                <th
                  className={`col-num ${sortKey === 'price' ? 'sorted' : ''}`}
                  aria-sort={sortKey === 'price' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <button
                    type="button"
                    className="th-sort-btn"
                    onClick={() => handleSort('price')}
                  >
                    {isStudent ? pick(lang, 'EDU price', 'EDU hind') : pick(lang, 'Regular', 'Tavahind')}
                    {sortKey === 'price' && (
                      <span className="th-sort-ind" aria-hidden="true">{sortDir === 'asc' ? '▲' : '▼'}</span>
                    )}
                    <span className="th-domain">{pick(lang, 'Monthly', 'Kuus')}</span>
                  </button>
                </th>
                {visibleColumns.map((col) => {
                  const colTr = lang === 'en' ? NEED_LABELS_EN[col.key] : col;
                  return (
                    <th
                      key={col.key}
                      className={sortKey === col.key ? 'sorted' : ''}
                      aria-sort={sortKey === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                      title={colTr.description}
                    >
                      <button
                        type="button"
                        className="th-sort-btn"
                        onClick={() => handleSort(col.key)}
                      >
                        {colTr.label}
                        {sortKey === col.key && (
                          <span className="th-sort-ind" aria-hidden="true">{sortDir === 'asc' ? '▲' : '▼'}</span>
                        )}
                        <span className="th-domain">{colTr.shortDomain}</span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {filteredPlans.map((rawPlan) => {
                const plan = localizePlan(rawPlan, lang);
                const isSelected = selectedPlan?.id === plan.id;
                const priceLbl = isStudent ? plan.eduPriceDisplay : plan.priceDisplay;
                const isEduFree = isStudent && plan.eduAvailability === 'individual-free';
                const isEduDisc = isStudent && plan.eduAvailability === 'individual-discount';
                return (
                  <tr
                    key={plan.id}
                    aria-selected={isSelected}
                    className={isSelected ? 'selected-row' : undefined}
                    onClick={() => {
                      setSelectedPlanId(plan.id);
                      if (isChinaProvider(plan.provider)) {
                        onFocusProvider('china');
                      } else if (
                        ['openai', 'anthropic', 'google', 'xai', 'meta', 'mistral'].includes(
                          plan.provider
                        )
                      ) {
                        onFocusProvider(plan.provider);
                      }
                    }}
                  >
                    <td className="cell-model">
                      <div className="model-name-row">
                        <button
                          type="button"
                          className="model-select-btn model-primary"
                          aria-pressed={isSelected}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPlanId(plan.id);
                            if (isChinaProvider(plan.provider)) {
                              onFocusProvider('china');
                            } else if (
                              ['openai', 'anthropic', 'google', 'xai', 'meta', 'mistral'].includes(
                                plan.provider
                              )
                            ) {
                              onFocusProvider(plan.provider);
                            }
                          }}
                        >
                          {plan.name}
                        </button>
                        {isEduFree && <span className="badge badge-open">{plan.eduShortTag}</span>}
                        {isEduDisc && <span className="badge badge-amber">{plan.eduShortTag}</span>}
                        {isStudent && plan.eduAvailability === 'campus-only' && (
                          <span className="badge badge-neutral">Campus EDU</span>
                        )}
                      </div>
                      <div className="model-org">
                        {plan.providerLabel} · {pick(lang, 'daily', 'igapäev')}: {plan.dailyDriverModel}
                      </div>
                    </td>
                    <td className="cell-meta" style={{ fontSize: 11.5 }}>
                      {priceLbl}
                    </td>
                    {visibleColumns.map((col) => {
                      const score = plan.scores[col.key];
                      const st = styleForScore(score);
                      return (
                        <td key={col.key} className="cell-score">
                          <div
                            className="score-box"
                            style={{ backgroundColor: st.bg, color: st.color }}
                            title={`${plan.name} · ${col.label}: ${score}/4 (${st.label})`}
                          >
                            {score}/4
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {selLoc && (
          <div className="plan-detail-drawer" role="region" aria-label={pick(lang, 'Selected plan details', 'Valitud paketi detailid')}>
            <div>
              <div className="plan-detail-label">
                {isStudent
                  ? pick(lang, 'Selected plan & EDU rule', 'Valitud pakett & EDU reegel')
                  : pick(lang, 'Selected plan & notes', 'Valitud pakett & märkused')}
              </div>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>
                {selLoc.name}
              </strong>
              <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)' }}>
                {selLoc.eduNote}
              </p>
            </div>
            <div>
              <div className="plan-detail-label">
                {pick(lang, 'Limit mechanism & tip', 'Limiidimehhanism & nipp')}
              </div>
              <div style={{ color: 'var(--ink-primary)', fontWeight: 500 }}>
                {selLoc.limitSummary}
              </div>
              <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)' }}>
                {selLoc.limitTip}
              </p>
            </div>
            <div>
              <div className="plan-detail-label">
                {pick(lang, 'In-plan model split & burn', 'Mudelijaotus & limiidikulu paketi sees')}
              </div>
              {(() => {
                const dailyRec = findModelByName(models, selLoc.dailyDriverModel);
                const heavyRec = findModelByName(models, selLoc.heavyModel);
                const dailyTurns = estimateTurnsPerWindow(dailyRec?.blendedPricePer1M);
                const heavyTurns = estimateTurnsPerWindow(heavyRec?.blendedPricePer1M);
                return (
                  <>
                    <div className="mono" style={{ fontSize: 12, color: 'var(--accent-open-deep)' }}>
                      {pick(lang, '80% daily:', '80% töö:')} {selLoc.dailyDriverModel}
                      {dailyRec?.blendedPricePer1M
                        ? ` (${formatBurnSpeed(dailyRec.blendedPricePer1M)} · ~${dailyTurns} ${pick(lang, 'turns', 'pär.')}/5h)`
                        : ''}
                    </div>
                    <div
                      className="mono"
                      style={{ fontSize: 12, color: 'var(--accent-closed-deep)', marginTop: 4 }}
                    >
                      {pick(lang, '20% peak:', '20% tipp:')} {selLoc.heavyModel}
                      {heavyRec?.blendedPricePer1M
                        ? ` (${formatBurnSpeed(heavyRec.blendedPricePer1M)} · ~${heavyTurns} ${pick(lang, 'turns', 'pär.')}/5h)`
                        : ''}
                    </div>
                  </>
                );
              })()}
              <p style={{ margin: '6px 0 0', color: 'var(--ink-secondary)', fontSize: 12 }}>
                {selLoc.bestFor}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="matrix-legend-row">
        <div className="ramp-legend">
          <span>{pick(lang, 'Fit scale (1–4):', 'Sobivuse skaala (1–4):')}</span>
          <span className="mono" style={{ fontSize: 11.5 }}>
            {pick(lang, '1 Weak', '1 Nõrk')}
          </span>
          <span className="ramp-bar" aria-hidden="true">
            {RAMP_COLORS.map((hex) => (
              <span key={hex} className="ramp-step" style={{ backgroundColor: hex }} />
            ))}
          </span>
          <span className="mono" style={{ fontSize: 11.5 }}>
            {pick(lang, '4 Excellent', '4 Väga hea')}
          </span>
        </div>
        <span style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
          {pick(
            lang,
            'Source: official provider pricing & EDU pages (Dec 2026).',
            'Allikas: teenusepakkujate avalikud lehed ja tingimused (dets 2026).'
          )}
        </span>
      </div>
    </section>
  );
};
