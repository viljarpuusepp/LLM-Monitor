import React, { useEffect, useMemo, useState } from 'react';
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

interface PlanNeedsMatrixProps {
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
        ['all', `Kõik (${visibleBasePlans.length})`],
        ['free', 'Tasuta / EDU $0'],
        ['edu', 'EDU valikud'],
        ['paid-20', '$4–$30/kuu'],
        ['china', 'Hiina mudelid'],
        ['heavy-api', 'Raske / API'],
      ]
    : [
        ['all', `Kõik (${visibleBasePlans.length})`],
        ['free', 'Tasuta ($0)'],
        ['paid-20', '$4–$30/kuu'],
        ['china', 'Hiina mudelid'],
        ['heavy-api', 'Raske / API'],
      ];

  return (
    <section className="editorial-section" id="plan-matrix" aria-labelledby="plan-matrix-heading">
      <div className="eyebrow">Joonis 2 / Pakettide × Vajaduste Maatriks</div>
      <h2 id="plan-matrix-heading" className="h2-title" style={{ marginTop: 6 }}>
        Ükski üksik pakett ei võida kõigis {visibleColumns.length} kategoorias
      </h2>
      <p className="section-subtitle">
        Võrdle {visibleBasePlans.length}{' '}
        {isStudent ? 'tasuta, EDU ja tasulist' : 'tasuta ja tasulist'} paketti (sh{' '}
        <strong>Meta Muse Free / Power</strong> video ja pildi jaoks). Klõpsa real, et näha
        täpseid tingimusi ja limiidisoovitust.
      </p>

      <div className="controls-bar" role="region" aria-label="Pakettide filter">
        <div className="control-group">
          <span className="control-label">Paketitüüp</span>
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
                  onClick={() => handleSort('name')}
                >
                  Pakett / Pakkuja
                  {sortKey === 'name' && (
                    <span className="th-sort-ind">{sortDir === 'asc' ? '▲' : '▼'}</span>
                  )}
                  <span className="th-domain">Klõpsa detailideks</span>
                </th>
                <th
                  className={`col-num ${sortKey === 'price' ? 'sorted' : ''}`}
                  onClick={() => handleSort('price')}
                >
                  {isStudent ? 'EDU hind' : 'Tavahind'}
                  {sortKey === 'price' && (
                    <span className="th-sort-ind">{sortDir === 'asc' ? '▲' : '▼'}</span>
                  )}
                  <span className="th-domain">Kuus</span>
                </th>
                {visibleColumns.map((col) => (
                  <th
                    key={col.key}
                    className={sortKey === col.key ? 'sorted' : ''}
                    onClick={() => handleSort(col.key)}
                    title={col.description}
                  >
                    {col.label}
                    {sortKey === col.key && (
                      <span className="th-sort-ind">{sortDir === 'asc' ? '▲' : '▼'}</span>
                    )}
                    <span className="th-domain">{col.shortDomain}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredPlans.map((plan) => {
                const isSelected = selectedPlan?.id === plan.id;
                const priceLbl = isStudent ? plan.eduPriceDisplay : plan.priceDisplay;
                const isEduFree = isStudent && plan.eduAvailability === 'individual-free';
                const isEduDisc = isStudent && plan.eduAvailability === 'individual-discount';
                return (
                  <tr
                    key={plan.id}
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
                        <span className="model-primary">{plan.name}</span>
                        {isEduFree && <span className="badge badge-open">{plan.eduShortTag}</span>}
                        {isEduDisc && <span className="badge badge-amber">{plan.eduShortTag}</span>}
                        {isStudent && plan.eduAvailability === 'campus-only' && (
                          <span className="badge badge-neutral">Campus EDU</span>
                        )}
                      </div>
                      <div className="model-org">
                        {plan.providerLabel} · igapäev: {plan.dailyDriverModel}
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

        {selectedPlan && (
          <div className="plan-detail-drawer" role="region" aria-label="Valitud paketi detailid">
            <div>
              <div className="plan-detail-label">
                {isStudent ? 'Valitud pakett & EDU reegel' : 'Valitud pakett & märkused'}
              </div>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>
                {selectedPlan.name}
              </strong>
              <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)' }}>
                {selectedPlan.eduNote}
              </p>
            </div>
            <div>
              <div className="plan-detail-label">Limiidimehhanism &amp; nipp</div>
              <div style={{ color: 'var(--ink-primary)', fontWeight: 500 }}>
                {selectedPlan.limitSummary}
              </div>
              <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)' }}>
                {selectedPlan.limitTip}
              </p>
            </div>
            <div>
              <div className="plan-detail-label">Mudelijaotus &amp; limiidikulu paketi sees</div>
              {(() => {
                const dailyRec = findModelByName(models, selectedPlan.dailyDriverModel);
                const heavyRec = findModelByName(models, selectedPlan.heavyModel);
                const dailyTurns = estimateTurnsPerWindow(dailyRec?.blendedPricePer1M);
                const heavyTurns = estimateTurnsPerWindow(heavyRec?.blendedPricePer1M);
                return (
                  <>
                    <div className="mono" style={{ fontSize: 11.5, color: 'var(--accent-open-deep)' }}>
                      80% töö: {selectedPlan.dailyDriverModel}
                      {dailyRec?.blendedPricePer1M
                        ? ` (${formatBurnSpeed(dailyRec.blendedPricePer1M)} · ~${dailyTurns} pär./5h)`
                        : ''}
                    </div>
                    <div
                      className="mono"
                      style={{ fontSize: 11.5, color: 'var(--accent-closed-deep)', marginTop: 4 }}
                    >
                      20% tipp: {selectedPlan.heavyModel}
                      {heavyRec?.blendedPricePer1M
                        ? ` (${formatBurnSpeed(heavyRec.blendedPricePer1M)} · ~${heavyTurns} pär./5h)`
                        : ''}
                    </div>
                  </>
                );
              })()}
              <p style={{ margin: '6px 0 0', color: 'var(--ink-muted)', fontSize: 11.5 }}>
                {selectedPlan.bestFor}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="matrix-legend-row">
        <div className="ramp-legend">
          <span>Sobivuse skaala (1–4):</span>
          <span className="mono" style={{ fontSize: 10.5 }}>
            1 Nõrk
          </span>
          <span className="ramp-bar" aria-hidden="true">
            {RAMP_COLORS.map((hex) => (
              <span key={hex} className="ramp-step" style={{ backgroundColor: hex }} />
            ))}
          </span>
          <span className="mono" style={{ fontSize: 10.5 }}>
            4 Väga hea
          </span>
        </div>
        <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
          Allikas: teenusepakkujate avalikud lehed ja tingimused (dets 2026).
        </span>
      </div>
    </section>
  );
};
