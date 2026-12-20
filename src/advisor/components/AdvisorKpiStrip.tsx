import React from 'react';
import type { ModelRecord } from '../../types/llm';
import { findModelByName } from '../data/plans';

interface AdvisorKpiStripProps {
  isStudent: boolean;
  models: ModelRecord[];
}

export const AdvisorKpiStrip: React.FC<AdvisorKpiStripProps> = ({ isStudent, models }) => {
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
    <section className="kpi-ledger" aria-label="Põhinäitajad">
      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker navy" aria-hidden="true" />
          <span>Parim $0 valik</span>
        </div>
        <div className="kpi-value">{isStudent ? 'EDU $0' : 'Tasuta'}</div>
        <div className="kpi-sub">
          {isStudent ? (
            <>
              <strong>Gemini AI Plus (12k)</strong> + <strong>Copilot Student</strong> (tähtaeg
              31.12.2026)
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
          <span>Soodsaim tasuline</span>
        </div>
        <div className="kpi-value">{isStudent ? '$5.99' : '$8.00'}</div>
        <div className="kpi-sub">
          {isStudent ? (
            <>
              <strong>Mistral Vibe Edu Pro</strong> (tavahind $14.99); Perplexity Edu{' '}
              <span className="mono">$10</span>/kuu
            </>
          ) : (
            <>
              <strong>ChatGPT Go</strong> kergeks tööks; <strong>Plus / Claude Pro</strong>{' '}
              <span className="mono">$20</span>/kuu
            </>
          )}
        </div>
      </div>

      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker ochre" aria-hidden="true" />
          <span>Limiidisääst paketi sees</span>
        </div>
        <div className="kpi-value">4×–{burnRatio}×</div>
        <div className="kpi-sub">
          vähem kulu kui tippmudelil (<strong>Sonnet 5.5</strong> vs Fable;{' '}
          <strong>Terra</strong> vs Astra)
        </div>
      </div>

      <div className="kpi-cell">
        <div className="kpi-cell-label">
          <span className="kpi-marker ink" aria-hidden="true" />
          <span>$20 API tokenivaru</span>
        </div>
        <div className="kpi-value">~{tokensFor20}M</div>
        <div className="kpi-sub">
          segatokenit (<strong>DeepSeek V4.1 Flash</strong>) ilma 5-tunni lukustuseta
        </div>
      </div>
    </section>
  );
};
