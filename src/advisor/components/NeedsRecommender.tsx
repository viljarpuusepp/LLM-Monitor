import React, { useMemo } from 'react';
import type { ModelRecord } from '../../types/llm';
import {
  type BudgetTier,
  estimateTurnsPerWindow,
  type FocusedProviderFilter,
  isChinaProvider,
  recommendPlans,
  USE_CASE_OPTIONS,
  type UseCaseId,
} from '../data/plans';
import { formatPrice } from '../../utils/format';

interface NeedsRecommenderProps {
  selectedUseCases: UseCaseId[];
  onToggleUseCase: (id: UseCaseId) => void;
  onResetUseCases: () => void;
  budget: BudgetTier;
  onBudgetChange: (b: BudgetTier) => void;
  isStudent: boolean;
  models: ModelRecord[];
  onFocusProvider: (p: FocusedProviderFilter) => void;
}

const BUDGET_OPTIONS: Array<{ id: BudgetTier; label: string; hint: string }> = [
  { id: 'free', label: '$0 Tasuta', hint: 'Ainult tasuta / EDU $0' },
  { id: 'under10', label: 'Kuni $10/kuu', hint: 'Mistral Edu, Go, Perplexity' },
  { id: 'under20', label: 'Kuni $20/kuu', hint: 'Plus, Claude Pro, Muse, API' },
  { id: 'heavy', label: 'Raske / API', hint: '$100+ või piiramatu kulu' },
];

export const NeedsRecommender: React.FC<NeedsRecommenderProps> = ({
  selectedUseCases,
  onToggleUseCase,
  onResetUseCases,
  budget,
  onBudgetChange,
  isStudent,
  models,
  onFocusProvider,
}) => {
  const rec = useMemo(
    () => recommendPlans(selectedUseCases, budget, isStudent, models),
    [selectedUseCases, budget, isStudent, models]
  );

  const primaryPrice = isStudent ? rec.primaryPlan.eduPriceDisplay : rec.primaryPlan.priceDisplay;
  const backupPrice = isStudent
    ? rec.freeBackupPlan.eduPriceDisplay
    : rec.freeBackupPlan.priceDisplay;

  return (
    <section className="editorial-section" id="recommender" aria-labelledby="rec-heading">
      <div className="eyebrow">Otsustustööriist / Isiklik Soovitus</div>
      <h2 id="rec-heading" className="h2-title" style={{ marginTop: 6 }}>
        Vali üks või mitu vajadust ja kuine eelarve
      </h2>
      <p className="section-subtitle">
        Soovitus liidab kõigi valitud vajaduste kaalud, arvestab automaatselt{' '}
        <strong>{isStudent ? 'Tudeng / EDU' : 'Tavakasutaja'}</strong> staatust ja pakub mitme
        vajaduse korral ka täiendava teise tööriista.
      </p>

      <div className="recommender-panel">
        <div className="rec-controls-grid">
          <div>
            <div className="rec-label-row">
              <div className="control-label">
                1. Peamised vajadused (vali üks või mitu · {selectedUseCases.length} valitud)
              </div>
              {selectedUseCases.length > 1 && (
                <button type="button" className="rec-reset-btn" onClick={onResetUseCases}>
                  Lähtesta valik
                </button>
              )}
            </div>
            <div className="rec-option-grid" role="group" aria-label="Peamised vajadused">
              {USE_CASE_OPTIONS.map((opt) => {
                const active = selectedUseCases.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    className={`rec-chip ${active ? 'active' : ''}`}
                    onClick={() => onToggleUseCase(opt.id)}
                  >
                    <span className="rec-chip-title-row">
                      {active && (
                        <span className="rec-chip-check" aria-hidden="true">
                          ✓
                        </span>
                      )}
                      <span>{opt.label}</span>
                    </span>
                    <span className="rec-chip-hint">{opt.shortHint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="control-label">2. Kuine eelarve</div>
            <div className="rec-option-grid" role="group" aria-label="Kuine eelarve">
              {BUDGET_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={budget === opt.id}
                  className={`rec-chip ${budget === opt.id ? 'active' : ''}`}
                  onClick={() => onBudgetChange(opt.id)}
                >
                  {opt.label}
                  <span className="rec-chip-hint">{opt.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3-Column Hairline Verdict */}
        <div className="verdict-grid" role="region" aria-live="polite" aria-label="Soovituse tulemus">
          <div className="verdict-col">
            <div className="verdict-kicker">
              01 · Soovitatav pakett ({selectedUseCases.length}{' '}
              {selectedUseCases.length === 1 ? 'vajadus' : 'vajadust'})
            </div>
            <div className="verdict-title">{rec.primaryPlan.name}</div>
            <div className="verdict-price">{primaryPrice}</div>
            <p className="verdict-copy">{rec.primaryPlan.bestFor}</p>
            <div className="verdict-meta">
              {rec.secondaryPlan ? (
                <>
                  {rec.secondaryReason ? `${rec.secondaryReason}: ` : 'Täiendav / alternatiiv: '}
                  <strong>{rec.secondaryPlan.name}</strong> (
                  {isStudent ? rec.secondaryPlan.eduPriceDisplay : rec.secondaryPlan.priceDisplay})
                </>
              ) : (
                rec.primaryPlan.limitSummary
              )}
            </div>
          </div>

          <div className="verdict-col">
            <div className="verdict-kicker vermilion">02 · Mudel limiidi säästmiseks</div>
            <div className="verdict-title">
              {rec.sweetSpotModel?.name ?? rec.primaryPlan.dailyDriverModel}
            </div>
            <div className="verdict-price">
              {rec.burnMultiplier && rec.eciRetentionPct ? (
                <>
                  {rec.burnMultiplier >= 10
                    ? `${Math.round(rec.burnMultiplier)}×`
                    : `${rec.burnMultiplier.toFixed(1)}×`}{' '}
                  aeglasem limiidikulu · {rec.eciRetentionPct.toFixed(1)}% tipust
                </>
              ) : (
                'Igapäevane põhimudel'
              )}
            </div>
            {rec.sweetSpotModel && rec.heavyModel && (
              <div className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                ~{estimateTurnsPerWindow(rec.sweetSpotModel.blendedPricePer1M)} vs ~
                {estimateTurnsPerWindow(rec.heavyModel.blendedPricePer1M)} päringut / 5h (4k tok)
              </div>
            )}
            <p className="verdict-copy">{rec.primaryPlan.limitTip}</p>
            <div className="verdict-meta">
              {rec.heavyModel && rec.sweetSpotModel ? (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    onFocusProvider(
                      isChinaProvider(rec.primaryPlan.provider)
                        ? 'china'
                        : rec.primaryPlan.provider
                    );
                    document.getElementById('burn-chart')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  Näita graafikul ({formatPrice(rec.sweetSpotModel.blendedPricePer1M)} vs{' '}
                  {formatPrice(rec.heavyModel.blendedPricePer1M)}) ↓
                </button>
              ) : (
                <span>Tippvaru: {rec.primaryPlan.heavyModel}</span>
              )}
            </div>
          </div>

          <div className="verdict-col">
            <div className="verdict-kicker ochre">03 · Parim $0 varuplaan</div>
            <div className="verdict-title">{rec.freeBackupPlan.name}</div>
            <div className="verdict-price">{backupPrice}</div>
            <p className="verdict-copy">{rec.freeBackupPlan.bestFor}</p>
            <div className="verdict-meta">{rec.freeBackupPlan.limitSummary}</div>
          </div>
        </div>

        {isStudent && (
          <div className="edu-callout">
            <strong>EDU märkus ({rec.primaryPlan.providerLabel}):</strong>{' '}
            {rec.primaryPlan.eduNote}
          </div>
        )}
      </div>
    </section>
  );
};
