import React from 'react';
import { type Lang, pick } from '../../i18n/lang';

interface RoutingWorkflowDiagramProps {
  lang: Lang;
}

export const RoutingWorkflowDiagram: React.FC<RoutingWorkflowDiagramProps> = ({ lang }) => {
  return (
    <section className="editorial-section" aria-labelledby="routing-heading">
      <div className="eyebrow">
        {pick(lang, 'Fig. 3 / 80–20 Quota-Saving Strategy', 'Joonis 3 / 80–20 Limiidisäästu Strateegia')}
      </div>
      <h2 id="routing-heading" className="h2-title" style={{ marginTop: 6 }}>
        {pick(
          lang,
          'How to work all day without hitting your paid plan limit mid-task',
          'Kuidas töötada kogu päeva nii, et tasulise paketi limiit ei lõppeks keset ülesannet'
        )}
      </h2>
      <p className="section-subtitle">
        {pick(
          lang,
          'Four practical steps stretch 5-hour and weekly quotas 4× to 8× longer without paying for a $100+ tier.',
          'Neli praktilist sammu hoiavad 5-tunni ja nädalalimiite 4× kuni 8× kauem, ilma et peaksid ostma $100+ kuupaketti.'
        )}
      </p>

      <div className="figure-plate">
        <div className="pipeline-svg-wrap">
          <svg
            className="pipeline-svg"
            viewBox="0 0 1000 170"
            role="img"
            aria-label={pick(
              lang,
              'Four-step workflow combining free/EDU base, Sweet Spot daily model, context hygiene, and flagship escalation',
              'Neljasammuline skeem, kuidas kombineerida tasuta/EDU baasi, Sweet Spot mudelit ja tippmudeli eskalatsiooni'
            )}
          >
            <defs>
              <marker
                id="routeArrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill="#161616" />
              </marker>
            </defs>

            <rect x="8" y="18" width="218" height="132" rx="2" fill="#f6f4ef" stroke="#b9b1a2" strokeWidth="1" />
            <line x1="8" y1="42" x2="226" y2="42" stroke="#dcd6ca" strokeWidth="1" />
            <text x="22" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#1d4e89">
              {pick(lang, '01 · ZERO-COST BASE', '01 · NULLKULU BAAS')}
            </text>
            <text x="22" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              {pick(lang, 'Activate Free / EDU', 'Aktiveeri tasuta / EDU')}
            </text>
            <text x="22" y="90" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Gemini AI Plus (12m, EU)', 'Gemini AI Plus (12k, EL)')}
            </text>
            <text x="22" y="110" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              GitHub Copilot Student IDE
            </text>
            <text x="22" y="130" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'DeepSeek / Claude Free backup', 'DeepSeek / Claude Free varuks')}
            </text>

            <line x1="226" y1="84" x2="262" y2="84" stroke="#161616" strokeWidth="1.3" markerEnd="url(#routeArrow)" />

            <rect x="264" y="18" width="218" height="132" rx="2" fill="#f6f4ef" stroke="#b9b1a2" strokeWidth="1" />
            <line x1="264" y1="42" x2="482" y2="42" stroke="#dcd6ca" strokeWidth="1" />
            <text x="278" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#c84b31">
              {pick(lang, '02 · 80% OF WORK', '02 · 80% TÖÖST')}
            </text>
            <text x="278" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              {pick(lang, 'Pick the Sweet Spot', 'Vali „Sweet Spot“ mudel')}
            </text>
            <text x="278" y="90" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              ChatGPT: GPT-6.1 Terra / Sol
            </text>
            <text x="278" y="110" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Claude: Sonnet 5.5 (not Fable)', 'Claude: Sonnet 5.5 (mitte Fable)')}
            </text>
            <text x="278" y="130" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              Gemini: Hydrogen / 3.8 Flash
            </text>

            <line x1="482" y1="84" x2="518" y2="84" stroke="#161616" strokeWidth="1.3" markerEnd="url(#routeArrow)" />

            <rect x="520" y="18" width="218" height="132" rx="2" fill="#f6f4ef" stroke="#b9b1a2" strokeWidth="1" />
            <line x1="520" y1="42" x2="738" y2="42" stroke="#dcd6ca" strokeWidth="1" />
            <text x="534" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#b57c14">
              {pick(lang, '03 · CONTEXT HYGIENE', '03 · KONTEKSTI HÜGIEEN')}
            </text>
            <text x="534" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              {pick(lang, 'Avoid bloated chats', 'Väldi paisunud vestlusi')}
            </text>
            <text x="534" y="90" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'New topic = new chat window', 'Uus teema = uus vestlusaken')}
            </text>
            <text x="534" y="110" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Store static PDFs in Projects', 'Pane püsifailid Projekti')}
            </text>
            <text x="534" y="130" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Batch small edits together', 'Ühenda küsimused ühte päringusse')}
            </text>

            <line x1="738" y1="84" x2="774" y2="84" stroke="#161616" strokeWidth="1.3" markerEnd="url(#routeArrow)" />

            <rect x="776" y="18" width="216" height="132" rx="2" fill="#ffffff" stroke="#161616" strokeWidth="1.5" />
            <line x1="776" y1="42" x2="992" y2="42" stroke="#161616" strokeWidth="1" />
            <text x="790" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#161616">
              {pick(lang, '04 · 20% ESCALATION', '04 · 20% ESKALATSIOON')}
            </text>
            <text x="790" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              {pick(lang, 'Flagship + API backup', 'Tippmudel + API varu')}
            </text>
            <text x="790" y="90" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Astra / Fable / Carbon only for', 'Astra / Fable / Carbon ainult')}
            </text>
            <text x="790" y="110" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'hard bugs & final review', 'raskeks veaks & lõppkontrolliks')}
            </text>
            <text x="790" y="130" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, '+ $5–10 OpenRouter reserve', '+ $5–10 OpenRouter hädavaru')}
            </text>
          </svg>
        </div>
      </div>
    </section>
  );
};
