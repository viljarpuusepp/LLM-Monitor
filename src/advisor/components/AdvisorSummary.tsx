import React from 'react';
import { type Lang, pick } from '../../i18n/lang';

interface AdvisorSummaryProps {
  lang: Lang;
  isStudent: boolean;
  pricedModelCount: number;
}

export const AdvisorSummary: React.FC<AdvisorSummaryProps> = ({
  lang,
  isStudent,
  pricedModelCount,
}) => {
  return (
    <section className="editorial-section tinted-band" id="summary-advisor" aria-labelledby="advisor-summary-heading">
      <div className="summary-band">
        <div>
          <h2 id="advisor-summary-heading" className="h2-title">
            {pick(
              lang,
              'Picking the right model inside your plan saves more quota than switching to the cheapest tier',
              'Kõige rohkem raha ja limiiti ei säästa odavaim pakett, vaid õige mudelivalik paketi sees'
            )}
          </h2>
          {lang === 'et' ? (
            <>
              <p className="summary-prose">
                Juhend ühendab <strong>19 LLM paketti</strong> (sh <strong>xAI Grok</strong>,{' '}
                <strong>Meta Muse</strong> ja Hiina mudelid; tavakasutaja vaates 15 ilma EDU-ta),{' '}
                <strong>{pricedModelCount} teksti-mudeli</strong> Epoch AI ECI ja OpenRouteri API
                andmed ning <strong>EKI Keelemudelite mõõdupuu</strong> eesti keele skoorid. Kuna
                täpseid sõnumipiiranguid ei avaldata, mõõdab 3:1 segahind limiidikulu.
              </p>
              <p className="summary-prose">
                Peamine leid on kaheosaline. Esiteks muudab <strong>tudengistaatus (EDU)</strong>{' '}
                valiku järsult: Euroopas tasuta <strong>Gemini AI Plus</strong> ja{' '}
                <strong>GitHub Copilot Student</strong> katavad enamiku õppetööst nullkuluga,
                samas kui ChatGPT ja Claude eraisiku allahindlust ei paku. Teiseks põletavad
                tippmudelid (nt <strong>GPT-6.3 Astra</strong>, <strong>Claude Fable 5.2</strong>)
                limiiti <strong>4× kuni 8× kiiremini</strong> kui kesktaseme mudelid (
                <strong>GPT-6.1 Terra</strong>, <strong>GPT-6.2 Sol</strong>,{' '}
                <strong>Claude Sonnet 5.5</strong>), kuigi ECI vahe jääb alla viie protsendi.
                Videoloome mudelit <strong>Muse Video 2</strong> ($0.08/sek) võrreldakse maatriksis,
                kuna sellel puudub teksti-ECI skoor.
              </p>
            </>
          ) : (
            <>
              <p className="summary-prose">
                This guide combines <strong>19 LLM plans</strong> (including{' '}
                <strong>xAI Grok</strong>, <strong>Meta Muse</strong>, and major Chinese platforms;
                15 non-EDU plans in Standard view) with live Epoch AI ECI scores, OpenRouter API
                pricing for <strong>{pricedModelCount} text models</strong>, and{' '}
                <strong>EKI Mõõdupuu</strong> Estonian benchmarks. Because exact soft caps are
                unpublished, 3:1 blended token cost proxies quota burn speed.
              </p>
              <p className="summary-prose">
                Two findings stand out. First, <strong>student status (EDU)</strong> shifts the
                value ranking sharply: in Europe, free <strong>Gemini AI Plus</strong> and{' '}
                <strong>GitHub Copilot Student</strong> cover most coursework at $0, whereas OpenAI
                and Anthropic offer no individual student discount. Second, flagship models such as{' '}
                <strong>GPT-6.3 Astra</strong> and <strong>Claude Fable 5.2</strong> burn quota{' '}
                <strong>4× to 8× faster</strong> than mid-tier models (
                <strong>GPT-6.1 Terra</strong>, <strong>GPT-6.2 Sol</strong>,{' '}
                <strong>Claude Sonnet 5.5</strong>) for less than 5% extra ECI score. Video model{' '}
                <strong>Muse Video 2</strong> ($0.08/sec) is compared in the matrix rather than the
                text-ECI chart.
              </p>
            </>
          )}
        </div>

        <aside
          className="summary-meta-box"
          aria-label={pick(lang, 'Guide scope', 'Juhendi ulatus')}
        >
          <div className="section-head-row" style={{ marginBottom: 4 }}>
            <span className="gate-code-tag yellow">{pick(lang, 'SCOPE', 'ULATUS')}</span>
            <strong style={{ fontSize: 13.5 }}>
              {pick(lang, 'Methodology & Status', 'Metoodika & Staatus')}
            </strong>
          </div>
          <ul className="summary-meta-list">
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'Active View', 'Aktiivne vaade')}
              </span>
              <span className="summary-meta-val">
                {isStudent
                  ? pick(lang, 'Student / EDU pricing', 'Tudeng / EDU hinnad')
                  : pick(lang, 'Standard pricing', 'Tavakasutaja hinnad')}
              </span>
            </li>
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'Plans Compared', 'Võrreldud pakette')}
              </span>
              <span className="summary-meta-val mono">
                {isStudent
                  ? pick(lang, '19 plans (incl. EDU)', '19 paketti (sh EDU)')
                  : pick(lang, '15 plans (EDU hidden)', '15 paketti (EDU peidetud)')}
              </span>
            </li>
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'Burn-Rate Proxy', 'Limiidikulu mõõdik')}
              </span>
              <span className="summary-meta-val mono">API $/1M (3:1)</span>
            </li>
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'Google EDU Deadline', 'EDU tähtaeg (Google)')}
              </span>
              <span className="summary-meta-val mono">31.12.2026</span>
            </li>
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'EU vs US Google EDU', 'EL-i vs USA Google EDU')}
              </span>
              <span className="summary-meta-val">AI Plus (2×) / AI Pro (4×)</span>
            </li>
            <li>
              <span className="summary-meta-key">
                {pick(lang, 'Estonian Tests', 'Eesti keele testid')}
              </span>
              <span className="summary-meta-val">EKI Mõõdupuu (7)</span>
            </li>
            <li>
              <span className="summary-meta-key">{pick(lang, '80/20 Rule', '80/20 reegel')}</span>
              <span className="summary-meta-val">
                {pick(lang, 'Sweet Spot → Flagship', 'Sweet Spot → Tippmudel')}
              </span>
            </li>
          </ul>
        </aside>
      </div>
    </section>
  );
};
