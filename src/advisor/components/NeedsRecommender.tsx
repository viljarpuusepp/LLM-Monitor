import React, { useMemo } from 'react';
import { type Lang, pick } from '../../i18n/lang';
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
import { localizePlan, USE_CASE_LABELS_EN } from '../data/planTranslations';
import { formatPrice, scrollToSection } from '../../utils/format';

interface NeedsRecommenderProps {
  lang: Lang;
  selectedUseCases: UseCaseId[];
  onToggleUseCase: (id: UseCaseId) => void;
  onResetUseCases: () => void;
  budget: BudgetTier;
  onBudgetChange: (b: BudgetTier) => void;
  isStudent: boolean;
  models: ModelRecord[];
  onFocusProvider: (p: FocusedProviderFilter) => void;
}

const BUDGET_OPTIONS: Array<{
  id: BudgetTier;
  labelEt: string;
  labelEn: string;
  hintEt: string;
  hintEn: string;
}> = [
  { id: 'free', labelEt: '$0 Tasuta', labelEn: '$0 Free', hintEt: 'Ainult tasuta / EDU $0', hintEn: 'Free & EDU $0 only' },
  { id: 'under10', labelEt: 'Kuni $10/kuu', labelEn: 'Up to $10/mo', hintEt: 'Mistral Edu, Go, Qwen', hintEn: 'Mistral Edu, Go, Qwen' },
  { id: 'under20', labelEt: 'Kuni $20/kuu', labelEn: 'Up to $20/mo', hintEt: 'Plus, Claude Pro, Muse, API', hintEn: 'Plus, Claude Pro, Muse, API' },
  { id: 'heavy', labelEt: 'Raske / API', labelEn: 'Heavy / API', hintEt: '$100+ või piiramatu kulu', hintEn: '$100+ or pay-as-you-go' },
];

export const NeedsRecommender: React.FC<NeedsRecommenderProps> = ({
  lang,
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

  const primary = localizePlan(rec.primaryPlan, lang);
  const secondary = rec.secondaryPlan ? localizePlan(rec.secondaryPlan, lang) : null;
  const backup = localizePlan(rec.freeBackupPlan, lang);

  const primaryPrice = isStudent ? primary.eduPriceDisplay : primary.priceDisplay;
  const backupPrice = isStudent ? backup.eduPriceDisplay : backup.priceDisplay;

  return (
    <section className="editorial-section" id="recommender" aria-labelledby="rec-heading" style={{ paddingTop: 22, paddingBottom: 22 }}>
      <div className="section-head-row">
        <span className="gate-code-tag">01</span>
        <h1 id="rec-heading" className="h1-title">
          {pick(lang, 'Which LLM plan fits your needs and budget?', 'Milline LLM pakett vastab sinu vajadustele ja eelarvele?')}
        </h1>
      </div>
      <p className="section-subtitle">
        {lang === 'en' ? (
          <>
            Combines weights across all selected needs, adjusts for your{' '}
            <strong>{isStudent ? 'Student / EDU' : 'Standard'}</strong> status, and suggests a
            complementary second tool when needs span multiple categories.
          </>
        ) : (
          <>
            Soovitus liidab kõigi valitud vajaduste kaalud, arvestab automaatselt{' '}
            <strong>{isStudent ? 'Tudeng / EDU' : 'Tavakasutaja'}</strong> staatust ja pakub mitme
            vajaduse korral ka täiendava teise tööriista.
          </>
        )}
      </p>

      <div className="recommender-panel">
        <div className="rec-controls-grid">
          <div>
            <div className="rec-label-row">
              <div className="control-label">
                {pick(
                  lang,
                  `1. Primary needs (select one or more · ${selectedUseCases.length} selected)`,
                  `1. Peamised vajadused (vali üks või mitu · ${selectedUseCases.length} valitud)`
                )}
              </div>
              {selectedUseCases.length > 1 && (
                <button type="button" className="rec-reset-btn" onClick={onResetUseCases}>
                  {pick(lang, 'Reset', 'Lähtesta valik')}
                </button>
              )}
            </div>
            <div className="rec-option-grid" role="group" aria-label={pick(lang, 'Primary needs', 'Peamised vajadused')}>
              {USE_CASE_OPTIONS.map((opt) => {
                const active = selectedUseCases.includes(opt.id);
                const lbl = lang === 'en' ? USE_CASE_LABELS_EN[opt.id].label : opt.label;
                const hint = lang === 'en' ? USE_CASE_LABELS_EN[opt.id].shortHint : opt.shortHint;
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
                      <span>{lbl}</span>
                    </span>
                    <span className="rec-chip-hint">{hint}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="control-label">{pick(lang, '2. Monthly budget', '2. Kuine eelarve')}</div>
            <div className="rec-option-grid" role="group" aria-label={pick(lang, 'Monthly budget', 'Kuine eelarve')}>
              {BUDGET_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={budget === opt.id}
                  className={`rec-chip ${budget === opt.id ? 'active' : ''}`}
                  onClick={() => onBudgetChange(opt.id)}
                >
                  {lang === 'en' ? opt.labelEn : opt.labelEt}
                  <span className="rec-chip-hint">
                    {!isStudent && opt.id === 'free'
                      ? pick(lang, 'Free plans only', 'Ainult tasuta paketid')
                      : !isStudent && opt.id === 'under10'
                        ? pick(lang, 'ChatGPT Go or Qwen Lite', 'ChatGPT Go või Qwen Lite')
                        : pick(lang, opt.hintEn, opt.hintEt)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3-Column Hairline Verdict */}
        <div className="verdict-grid" role="region" aria-live="polite" aria-label={pick(lang, 'Recommendation verdict', 'Soovituse tulemus')}>
          <div className="verdict-col">
            <div className="verdict-kicker">
              {pick(
                lang,
                `01 · Recommended plan (${selectedUseCases.length} ${selectedUseCases.length === 1 ? 'need' : 'needs'})`,
                `01 · Soovitatav pakett (${selectedUseCases.length} ${selectedUseCases.length === 1 ? 'vajadus' : 'vajadust'})`
              )}
            </div>
            <div className="verdict-title">{primary.name}</div>
            <div className="verdict-price">{primaryPrice}</div>
            <p className="verdict-copy">{primary.bestFor}</p>
            <div className="verdict-meta">
              {secondary ? (
                <>
                  {pick(lang, 'Complementary / alternative: ', rec.secondaryReason ? `${rec.secondaryReason}: ` : 'Täiendav / alternatiiv: ')}
                  <strong>{secondary.name}</strong> (
                  {isStudent ? secondary.eduPriceDisplay : secondary.priceDisplay})
                </>
              ) : (
                primary.limitSummary
              )}
            </div>
          </div>

          <div className="verdict-col">
            <div className="verdict-kicker vermilion">
              {pick(lang, '02 · Model to save quota', '02 · Mudel limiidi säästmiseks')}
            </div>
            <div className="verdict-title">
              {rec.sweetSpotModel?.name ?? primary.dailyDriverModel}
            </div>
            <div className="verdict-price">
              {rec.burnMultiplier && rec.eciRetentionPct ? (
                <>
                  {rec.burnMultiplier >= 10
                    ? `${Math.round(rec.burnMultiplier)}×`
                    : `${rec.burnMultiplier.toFixed(1)}×`}{' '}
                  {pick(lang, 'slower burn', 'aeglasem limiidikulu')} · {rec.eciRetentionPct.toFixed(1)}%{' '}
                  {pick(lang, 'of peak', 'tipust')}
                </>
              ) : (
                pick(lang, 'Default daily model', 'Igapäevane põhimudel')
              )}
            </div>
            {rec.sweetSpotModel && rec.heavyModel && (
              <div className="mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                ~{estimateTurnsPerWindow(rec.sweetSpotModel.blendedPricePer1M)} vs ~
                {estimateTurnsPerWindow(rec.heavyModel.blendedPricePer1M)}{' '}
                {pick(lang, 'turns / 5h (4k tok)', 'päringut / 5h (4k tok)')}
              </div>
            )}
            <p className="verdict-copy">{primary.limitTip}</p>
            <div className="verdict-meta">
              {rec.heavyModel && rec.sweetSpotModel ? (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    onFocusProvider(
                      isChinaProvider(primary.provider) ? 'china' : primary.provider
                    );
                    scrollToSection('burn-chart');
                  }}
                >
                  {pick(lang, 'Show on chart', 'Näita graafikul')} (
                  {formatPrice(rec.sweetSpotModel.blendedPricePer1M)} vs{' '}
                  {formatPrice(rec.heavyModel.blendedPricePer1M)}) ↓
                </button>
              ) : (
                <span>
                  {pick(lang, 'Heavy backup:', 'Tippvaru:')} {primary.heavyModel}
                </span>
              )}
            </div>
          </div>

          <div className="verdict-col">
            <div className="verdict-kicker ochre">
              {pick(lang, '03 · Best $0 backup', '03 · Parim $0 varuplaan')}
            </div>
            <div className="verdict-title">{backup.name}</div>
            <div className="verdict-price">{backupPrice}</div>
            <p className="verdict-copy">{backup.bestFor}</p>
            <div className="verdict-meta">{backup.limitSummary}</div>
          </div>
        </div>

        {isStudent && (
          <div className="edu-callout">
            <strong>
              {pick(lang, `EDU note (${primary.providerLabel}):`, `EDU märkus (${primary.providerLabel}):`)}
            </strong>{' '}
            {primary.eduNote}
          </div>
        )}
      </div>
    </section>
  );
};
