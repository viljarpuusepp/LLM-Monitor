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
              'Choose a plan for your needs and a model for each task',
              'Vali pakett oma vajaduste ja mudel ülesande järgi'
            )}
          </h2>
          {lang === 'et' ? (
            <>
              <p className="summary-prose">
                Selles vaates võrdleme <strong>{isStudent ? 19 : 15} paketti</strong>.
                Tekstimudelite võimekust näitab Epoch AI ECI ja eesti keele oskust{' '}
                <strong>EKI Keelemudelite mõõdupuu</strong>. Hinnaandmed on olemas{' '}
                <strong>{pricedModelCount} tekstimudeli</strong> kohta. Kuna täpsed sõnumilimiidid
                pole alati avalikud, kasutame mudelite võrdlemiseks API segahinda: kolm
                sisendtokenit ühe väljundtokeni kohta. See ei näita, mitu sõnumit pakett lubab.
                Kuuhind ja mudeli API hind vastavad eri küsimustele: esimene näitab tellimuse
                maksumust, teine aitab võrrelda sama mahuga päringuid.
              </p>
              <p className="summary-prose">
                {isStudent ? (
                  <>
                    Tingimustele vastav tudeng saab Eestis 12 kuuks tasuta{' '}
                    <strong>Gemini AI Plusi</strong> ning võib kooditööks kasutada tasuta{' '}
                    <strong>GitHub Copilot Studenti</strong>. Mõlemal pakkumisel on oma tingimused.
                  </>
                ) : (
                  <>
                    Proovi enne tellimist tasuta paketti oma tavapäraste ülesannetega. Tasuline
                    pakett võib olla mõistlik, kui kasutuspiir segab tööd või vajad funktsiooni,
                    mida tasuta paketis pole.
                  </>
                )}{' '}
                Vali igapäevatööks säästlikum mudel ja jäta tippmudel ülesanneteks, kus lisavõimekus
                aitab. Eesti keele tööde puhul vaata eraldi EKI tulemusi. Videomudelit{' '}
                <strong>Muse Video 2</strong> võrdleme maatriksis, mitte teksti-ECI graafikul.
              </p>
            </>
          ) : (
            <>
              <p className="summary-prose">
                This view compares <strong>{isStudent ? 19 : 15} plans</strong>. Epoch AI ECI measures
                text model capability, while <strong>EKI Mõõdupuu</strong> tests Estonian language
                performance. Price data is available for <strong>{pricedModelCount} text models</strong>.
                Because exact message limits are not always public, we compare models using a
                blended API price: three input tokens for every output token. This does not tell
                you how many messages a subscription allows. The monthly fee tells you what you
                pay for the subscription; the API price helps compare requests of the same size.
              </p>
              <p className="summary-prose">
                {isStudent ? (
                  <>
                    Eligible students in Estonia can claim 12 months of <strong>Gemini AI Plus</strong>{' '}
                    at no charge and use <strong>GitHub Copilot Student</strong> for coding. Each
                    offer has its own eligibility rules.
                  </>
                ) : (
                  <>
                    Try a free plan on your usual tasks before subscribing. A paid plan may be
                    worth it if the usage cap interrupts your work or you need a feature the free
                    plan lacks.
                  </>
                )}{' '}
                Use an efficient model for routine work and save the flagship for tasks that need
                it. For Estonian tasks, check the EKI results separately. The matrix covers{' '}
                <strong>Muse Video 2</strong>; the text ECI chart does not.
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
            {isStudent && (
              <>
                <li>
                  <span className="summary-meta-key">
                    {pick(lang, 'Google offer: claim by', 'Google’i pakkumise taotlustähtaeg')}
                  </span>
                  <span className="summary-meta-val mono">31.12.2026</span>
                </li>
                <li>
                  <span className="summary-meta-key">
                    {pick(lang, 'Google student offer: Estonia / US', 'Google’i tudengipakkumine: Eesti / USA')}
                  </span>
                  <span className="summary-meta-val">AI Plus / AI Pro</span>
                </li>
              </>
            )}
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
