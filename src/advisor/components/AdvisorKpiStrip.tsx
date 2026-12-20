import React from 'react';
import { type Lang, pick } from '../../i18n/lang';
import type { ModelRecord } from '../../types/llm';
import { findModelByName } from '../data/plans';

interface AdvisorKpiStripProps {
  lang: Lang;
  isStudent: boolean;
  models: ModelRecord[];
}

export const AdvisorKpiStrip: React.FC<AdvisorKpiStripProps> = ({ lang, isStudent, models }) => {
  const dsFlash = findModelByName(models, 'DeepSeek V4.1 Flash 1017');
  const tokensFor20 =
    dsFlash?.blendedPricePer1M && dsFlash.blendedPricePer1M > 0
      ? Math.round(20 / dsFlash.blendedPricePer1M)
      : 114;

  const gptHeavy = findModelByName(models, 'GPT-6.3 Astra');
  const gptSweet = findModelByName(models, 'GPT-6.1 Terra');
  const burnRatio =
    gptHeavy?.blendedPricePer1M && gptSweet?.blendedPricePer1M && gptSweet.blendedPricePer1M > 0
      ? Math.round(gptHeavy.blendedPricePer1M / gptSweet.blendedPricePer1M)
      : 8;

  return (
    <section className="kpi-ledger" aria-label={pick(lang, 'Key metrics', 'Põhinäitajad')}>
      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker navy" aria-hidden="true" />
          <span>{pick(lang, 'Best $0 Option', 'Parim $0 valik')}</span>
        </div>
        <div className="kpi-value">{isStudent ? 'EDU $0' : pick(lang, 'Free', 'Tasuta')}</div>
        <div className="kpi-sub">
          {isStudent ? (
            <>
              <strong>Gemini AI Plus (12m)</strong> + <strong>Copilot Student</strong> (
              {pick(lang, 'deadline Dec 31, 2026', 'tähtaeg 31.12.2026')})
            </>
          ) : (
            <>
              <strong>ChatGPT Free</strong> + <strong>Claude Free</strong> +{' '}
              <strong>DeepSeek Web</strong>
            </>
          )}
        </div>
      </div>

      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker vermilion" aria-hidden="true" />
          <span>{pick(lang, 'Cheapest Paid Plan', 'Soodsaim tasuline')}</span>
        </div>
        <div className="kpi-value">{isStudent ? '$5.99' : '$4.00'}</div>
        <div className="kpi-sub">
          {isStudent ? (
            <>
              <strong>Mistral Vibe Edu Pro</strong> ({pick(lang, 'regular $14.99', 'tavahind $14.99')}
              ); Perplexity Edu <span className="mono">$10</span>/{pick(lang, 'mo', 'kuu')}
            </>
          ) : (
            <>
              <strong>Qwen Lite</strong> ($4) / <strong>ChatGPT Go</strong> ($8);{' '}
              <strong>Plus &amp; Pro</strong> <span className="mono">$20</span>/
              {pick(lang, 'mo', 'kuu')}
            </>
          )}
        </div>
      </div>

      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker ochre" aria-hidden="true" />
          <span>{pick(lang, 'In-Plan Limit Savings', 'Limiidisääst paketi sees')}</span>
        </div>
        <div className="kpi-value">4×–{burnRatio}×</div>
        <div className="kpi-sub">
          {pick(lang, 'slower burn than flagships', 'vähem kulu kui tippmudelil')} (
          <strong>Sonnet 5.5</strong> vs Fable; <strong>Terra</strong> vs Astra)
        </div>
      </div>

      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker ink" aria-hidden="true" />
          <span>{pick(lang, '$20 API Reserve', '$20 API tokenivaru')}</span>
        </div>
        <div className="kpi-value">~{tokensFor20}M</div>
        <div className="kpi-sub">
          {pick(lang, 'blended tokens on', 'segatokenit')} (
          <strong>DeepSeek V4.1 Flash</strong>){' '}
          {pick(lang, 'with no 5h lockout', 'ilma 5-tunni lukustuseta')}
        </div>
      </div>
    </section>
  );
};
