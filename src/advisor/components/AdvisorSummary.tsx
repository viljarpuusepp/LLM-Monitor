import React from 'react';

interface AdvisorSummaryProps {
  isStudent: boolean;
  pricedModelCount: number;
}

export const AdvisorSummary: React.FC<AdvisorSummaryProps> = ({
  isStudent,
  pricedModelCount,
}) => {
  return (
    <section className="editorial-section" aria-labelledby="advisor-summary-heading">
      <div className="summary-band">
        <div>
          <div className="eyebrow">Andmestik &amp; Peamine Tulemus</div>
          <h2 id="advisor-summary-heading" className="h2-title" style={{ marginTop: 6 }}>
            Kõige rohkem raha ja limiiti ei säästa odavaim pakett, vaid õige mudelivalik paketi sees
          </h2>
          {/* Hoitud rangelt 100–250 sõna piires (LTAT.02.008 nõue) */}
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
            <strong>GitHub Copilot Student</strong> katavad enamiku õppetööst nullkuluga, samas kui
            ChatGPT ja Claude eraisiku allahindlust ei paku. Teiseks põletavad tippmudelid (nt{' '}
            <strong>GPT-6.3 Astra</strong>, <strong>Claude Fable 5.2</strong>) limiiti{' '}
            <strong>4× kuni 8× kiiremini</strong> kui kesktaseme mudelid (
            <strong>GPT-6.1 Terra</strong>, <strong>GPT-6.2 Sol</strong>,{' '}
            <strong>Claude Sonnet 5.5</strong>), kuigi ECI vahe jääb alla viie protsendi. Videoloome
            mudelit <strong>Muse Video 2</strong> ($0.08/sek) võrreldakse maatriksis, kuna sellel
            puudub teksti-ECI skoor.
          </p>
        </div>

        <aside className="summary-meta-box" aria-label="Juhendi ulatus">
          <div className="eyebrow">Metoodika &amp; Staatus</div>
          <ul className="summary-meta-list">
            <li>
              <span className="summary-meta-key">Aktiivne vaade</span>
              <span className="summary-meta-val">
                {isStudent ? 'Tudeng / EDU hinnad' : 'Tavakasutaja hinnad'}
              </span>
            </li>
            <li>
              <span className="summary-meta-key">Võrreldud pakette</span>
              <span className="summary-meta-val mono">
                {isStudent ? '19 paketti (sh EDU)' : '15 paketti (EDU peidetud)'}
              </span>
            </li>
            <li>
              <span className="summary-meta-key">Limiidikulu mõõdik</span>
              <span className="summary-meta-val mono">API $/1M (3:1)</span>
            </li>
            <li>
              <span className="summary-meta-key">EDU tähtaeg (Google)</span>
              <span className="summary-meta-val mono">31.12.2026</span>
            </li>
            <li>
              <span className="summary-meta-key">EL-i vs USA Google EDU</span>
              <span className="summary-meta-val">AI Plus (2×) / AI Pro (4×)</span>
            </li>
            <li>
              <span className="summary-meta-key">Eesti keele testid</span>
              <span className="summary-meta-val">EKI Mõõdupuu (7 testi)</span>
            </li>
            <li>
              <span className="summary-meta-key">80/20 reegel</span>
              <span className="summary-meta-val">Sweet Spot → Tippmudel</span>
            </li>
          </ul>
        </aside>
      </div>
    </section>
  );
};
