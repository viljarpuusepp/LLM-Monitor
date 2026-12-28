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
    <section className="advisor-rail-grid" aria-label={pick(lang, 'Key metrics', 'Põhinäitajad')}>
      <div className="advisor-rail-cell yellow-lead">
        <div className="side-stat-tag">{pick(lang, 'Best $0 Option', 'Parim $0 valik')}</div>
        <div className="advisor-rail-num">{isStudent ? 'EDU $0' : pick(lang, 'Free', 'Tasuta')}</div>
        <div className="side-stat-cap">
          {isStudent ? (
            <>
              <strong>Gemini AI Plus</strong> ({pick(lang, 'claim by 31.12.2026', 'taotle hiljemalt 31.12.2026')}) +{' '}
              <strong>Copilot Student</strong>
            </>
          ) : (
            <>
              <strong>ChatGPT Free</strong> + <strong>Claude Free</strong> + <strong>DeepSeek</strong>
            </>
          )}
        </div>
      </div>

      <div className="advisor-rail-cell">
        <div className="side-stat-tag">{pick(lang, 'Cheapest Paid Plan', 'Soodsaim tasuline')}</div>
        <div className="advisor-rail-num">{isStudent ? '$5.99' : '$4.00'}</div>
        <div className="side-stat-cap">
          {isStudent ? (
            <>
              <strong>Mistral Vibe Edu</strong> ({pick(lang, 'reg. $14.99', 'tavahind $14.99')}) ·
              Perplexity Edu $10
            </>
          ) : (
            <>
              <strong>Qwen Lite</strong> ($4) / <strong>ChatGPT Go</strong> ($8) · Plus $20
            </>
          )}
        </div>
      </div>

      <div className="advisor-rail-cell">
        <div className="side-stat-tag">{pick(lang, 'In-Plan Limit Savings', 'Limiidisääst')}</div>
        <div className="advisor-rail-num">4×–{burnRatio}×</div>
        <div className="side-stat-cap">
          {pick(lang, 'slower burn vs flagships', 'vähem kulu kui tippmudelil')} (Sonnet vs Fable;
          Terra vs Astra)
        </div>
      </div>

      <div className="advisor-rail-cell">
        <div className="side-stat-tag">{pick(lang, '$20 API Reserve', '$20 API tokenivaru')}</div>
        <div className="advisor-rail-num">~{tokensFor20}M</div>
        <div className="side-stat-cap">
          {pick(lang, 'blended tokens (DeepSeek Flash)', 'segatokenit (DeepSeek Flash)')}{' '}
          {pick(lang, 'with no 5h lockout', 'ilma 5h lukuta')}
        </div>
      </div>
    </section>
  );
};
