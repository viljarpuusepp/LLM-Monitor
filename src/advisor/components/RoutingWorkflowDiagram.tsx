import React from 'react';
import { type Lang, pick } from '../../i18n/lang';

interface RoutingWorkflowDiagramProps {
  lang: Lang;
}

export const RoutingWorkflowDiagram: React.FC<RoutingWorkflowDiagramProps> = ({ lang }) => {
  return (
    <section className="editorial-section" id="routing-section" aria-labelledby="routing-heading">
      <div className="section-head-row">
        <span className="gate-code-tag">04</span>
        <h2 id="routing-heading" className="h2-title">
          {pick(
            lang,
            'How to work all day without hitting your paid plan limit mid-task',
            'Kuidas töötada kogu päeva nii, et tasulise paketi limiit ei lõppeks keset ülesannet'
          )}
        </h2>
      </div>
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
            viewBox="0 0 1000 184"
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
                <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill="#111214" />
              </marker>
            </defs>

            <rect x="8" y="16" width="218" height="150" fill="#ffffff" stroke="#111214" strokeWidth="2" />
            <rect x="8" y="16" width="218" height="32" fill="#f5c400" stroke="#111214" strokeWidth="2" />
            <text x="20" y="36" fontFamily="Chivo Mono, monospace" fontSize="11.5" fontWeight="600" fill="#111214">
              {pick(lang, '01 · ZERO-COST BASE', '01 · NULLKULU BAAS')}
            </text>
            <text x="20" y="72" fontFamily="Archivo, sans-serif" fontSize="15.5" fontWeight="800" fill="#111214">
              {pick(lang, 'Activate Free / EDU', 'Aktiveeri tasuta / EDU')}
            </text>
            <text x="20" y="96" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              {pick(lang, 'Gemini AI Plus (12m, EU)', 'Gemini AI Plus (12k, EL)')}
            </text>
            <text x="20" y="118" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              GitHub Copilot Student IDE
            </text>
            <text x="20" y="140" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              {pick(lang, 'DeepSeek / Claude Free backup', 'DeepSeek / Claude Free varuks')}
            </text>

            <line x1="226" y1="90" x2="262" y2="90" stroke="#111214" strokeWidth="2" markerEnd="url(#routeArrow)" />

            <rect x="264" y="16" width="218" height="150" fill="#ffffff" stroke="#111214" strokeWidth="2" />
            <rect x="264" y="16" width="218" height="32" fill="#0057b8" stroke="#111214" strokeWidth="2" />
            <text x="276" y="36" fontFamily="Chivo Mono, monospace" fontSize="11.5" fontWeight="600" fill="#ffffff">
              {pick(lang, '02 · 80% OF WORK', '02 · 80% TÖÖST')}
            </text>
            <text x="276" y="72" fontFamily="Archivo, sans-serif" fontSize="15.5" fontWeight="800" fill="#111214">
              {pick(lang, 'Pick the Sweet Spot', 'Vali „Sweet Spot“')}
            </text>
            <text x="276" y="96" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              ChatGPT: GPT-6.1 Terra / Sol
            </text>
            <text x="276" y="118" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              {pick(lang, 'Claude: Sonnet 5.5 (not Fable)', 'Claude: Sonnet 5.5 (mitte Fable)')}
            </text>
            <text x="276" y="140" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              Gemini: Hydrogen / 3.8 Flash
            </text>

            <line x1="482" y1="90" x2="518" y2="90" stroke="#111214" strokeWidth="2" markerEnd="url(#routeArrow)" />

            <rect x="520" y="16" width="218" height="150" fill="#ffffff" stroke="#111214" strokeWidth="2" />
            <rect x="520" y="16" width="218" height="32" fill="#d9381e" stroke="#111214" strokeWidth="2" />
            <text x="532" y="36" fontFamily="Chivo Mono, monospace" fontSize="11.5" fontWeight="600" fill="#ffffff">
              {pick(lang, '03 · CONTEXT HYGIENE', '03 · KONTEKSTI HÜGIEEN')}
            </text>
            <text x="532" y="72" fontFamily="Archivo, sans-serif" fontSize="15.5" fontWeight="800" fill="#111214">
              {pick(lang, 'Avoid bloated chats', 'Väldi paisunud vestlusi')}
            </text>
            <text x="532" y="96" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              {pick(lang, 'New topic = new chat window', 'Uus teema = uus vestlusaken')}
            </text>
            <text x="532" y="118" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              {pick(lang, 'Store static PDFs in Projects', 'Pane püsifailid Projekti')}
            </text>
            <text x="532" y="140" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              {pick(lang, 'Batch small edits together', 'Ühenda küsimused üheks')}
            </text>

            <line x1="738" y1="90" x2="774" y2="90" stroke="#111214" strokeWidth="2" markerEnd="url(#routeArrow)" />

            <rect x="776" y="16" width="216" height="150" fill="#ffffff" stroke="#111214" strokeWidth="2" />
            <rect x="776" y="16" width="216" height="32" fill="#111214" stroke="#111214" strokeWidth="2" />
            <text x="788" y="36" fontFamily="Chivo Mono, monospace" fontSize="11.5" fontWeight="600" fill="#f5c400">
              {pick(lang, '04 · 20% ESCALATION', '04 · 20% ESKALATSIOON')}
            </text>
            <text x="788" y="72" fontFamily="Archivo, sans-serif" fontSize="15.5" fontWeight="800" fill="#111214">
              {pick(lang, 'Flagship + API backup', 'Tippmudel + API varu')}
            </text>
            <text x="788" y="96" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              {pick(lang, 'Astra / Fable / Carbon only for', 'Astra / Fable / Carbon ainult')}
            </text>
            <text x="788" y="118" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              {pick(lang, 'hard bugs & final review', 'raskeks veaks & lõppkontrolliks')}
            </text>
            <text x="788" y="140" fontFamily="Archivo, sans-serif" fontSize="12" fill="#3d4248">
              {pick(lang, '+ $5–10 OpenRouter reserve', '+ $5–10 OpenRouter hädavaru')}
            </text>
          </svg>
        </div>
      </div>
    </section>
  );
};
