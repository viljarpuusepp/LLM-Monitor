import React from 'react';
import { type Lang, pick } from '../i18n/lang';

interface PipelineDiagramProps {
  lang: Lang;
}

export const PipelineDiagram: React.FC<PipelineDiagramProps> = ({ lang }) => {
  return (
    <section
      className="editorial-section tinted-band"
      id="pipeline-section"
      aria-labelledby="pipeline-heading"
    >
      <div className="section-head-row">
        <span className="gate-code-tag">05</span>
        <h2 id="pipeline-heading" className="h2-title">
          {pick(
            lang,
            'Automated data pipeline keeps models and prices current',
            'Automaatne andmetoru hoiab mudelid ja hinnad ajakohasena'
          )}
        </h2>
      </div>
      <p className="section-subtitle">
        {pick(
          lang,
          "A daily GitHub Actions workflow rebuilds the verified benchmark snapshot, while the browser syncs live against OpenRouter's public API on load.",
          'Igapäevane GitHub Actions töövoog uuendab testide andmebaasi ning brauser sünkroniseerib OpenRouteri avaliku API-ga.'
        )}
      </p>

      <div className="figure-plate">
        <div className="pipeline-svg-wrap">
          <svg
            className="pipeline-svg"
            viewBox="0 0 1040 192"
            role="img"
            aria-label={pick(
              lang,
              'Four-stage technical architecture diagram from public APIs through normalization and quality checks to the live dashboard',
              'Neljasammuline andmetoru avalikest allikatest kuni reaalajas dashboardini'
            )}
          >
            <defs>
              <marker
                id="schArrow"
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

            <rect x="8" y="16" width="234" height="160" fill="#ffffff" stroke="#111214" strokeWidth="2" />
            <rect x="8" y="16" width="234" height="34" fill="#f5c400" stroke="#111214" strokeWidth="2" />
            <text x="20" y="38" fontFamily="Chivo Mono, monospace" fontSize="13" fontWeight="600" fill="#111214">
              {pick(lang, '01 · PUBLIC SOURCES', '01 · ALLIKAD')}
            </text>
            <text x="20" y="74" fontFamily="Archivo, sans-serif" fontSize="16" fontWeight="800" fill="#111214">
              {pick(lang, 'Zero-Key Feeds', 'Võtmevabad vood')}
            </text>
            <text x="20" y="99" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              Epoch AI benchmark_data.zip
            </text>
            <text x="20" y="120" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              OpenRouter /api/v1/models
            </text>
            <text x="20" y="141" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              Models.dev /api.json ({pick(lang, 'fallback', 'varu')})
            </text>
            <text x="20" y="162" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              EKI Mõõdupuu (mõõdupuu.eki.ee)
            </text>

            <line x1="242" y1="96" x2="270" y2="96" stroke="#111214" strokeWidth="2" markerEnd="url(#schArrow)" />

            <rect x="272" y="16" width="234" height="160" fill="#ffffff" stroke="#111214" strokeWidth="2" />
            <rect x="272" y="16" width="234" height="34" fill="#0057b8" stroke="#111214" strokeWidth="2" />
            <text x="284" y="38" fontFamily="Chivo Mono, monospace" fontSize="13" fontWeight="600" fill="#ffffff">
              {pick(lang, '02 · AUTOMATION', '02 · AUTOMAATIKA')}
            </text>
            <text x="284" y="74" fontFamily="Archivo, sans-serif" fontSize="16" fontWeight="800" fill="#111214">
              {pick(lang, 'Python ETL & CI', 'Python ETL & CI')}
            </text>
            <text x="284" y="101" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              {pick(lang, 'Cron rebuild daily 06:00 UTC', 'Igapäevane uuendus 06:00 UTC')}
            </text>
            <text x="284" y="124" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              {pick(lang, 'Multi-tier name matching', 'Mitmetasandiline nimesobitus')}
            </text>
            <text x="284" y="147" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              {pick(lang, 'Client-side live API refresh', 'Reaalaja API värskendus brauseris')}
            </text>

            <line x1="506" y1="96" x2="534" y2="96" stroke="#111214" strokeWidth="2" markerEnd="url(#schArrow)" />

            <rect x="536" y="16" width="234" height="160" fill="#ffffff" stroke="#111214" strokeWidth="2" />
            <rect x="536" y="16" width="234" height="34" fill="#d9381e" stroke="#111214" strokeWidth="2" />
            <text x="548" y="38" fontFamily="Chivo Mono, monospace" fontSize="13" fontWeight="600" fill="#ffffff">
              {pick(lang, '03 · DATA GUARDS', '03 · KONTROLLID')}
            </text>
            <text x="548" y="74" fontFamily="Archivo, sans-serif" fontSize="16" fontWeight="800" fill="#111214">
              {pick(lang, 'Cleaning & Rules', 'Puhastus & reeglid')}
            </text>
            <text x="548" y="101" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              {pick(lang, 'Exclude :free / :batch / :tee', 'Eemalda :free / :batch / :tee')}
            </text>
            <text x="548" y="124" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              {pick(lang, 'Missing scores = null (≠ 0%)', 'Puuduvad testid = null (≠ 0%)')}
            </text>
            <text x="548" y="147" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              {pick(lang, '3:1 blended price & Pareto', '3:1 segahind & Pareto arvutus')}
            </text>

            <line x1="770" y1="96" x2="798" y2="96" stroke="#111214" strokeWidth="2" markerEnd="url(#schArrow)" />

            <rect x="800" y="16" width="232" height="160" fill="#ffffff" stroke="#111214" strokeWidth="2" />
            <rect x="800" y="16" width="232" height="34" fill="#111214" stroke="#111214" strokeWidth="2" />
            <text x="812" y="38" fontFamily="Chivo Mono, monospace" fontSize="13" fontWeight="600" fill="#f5c400">
              {pick(lang, '04 · PUBLICATION', '04 · VÄLJUND')}
            </text>
            <text x="812" y="74" fontFamily="Archivo, sans-serif" fontSize="16" fontWeight="800" fill="#111214">
              {pick(lang, 'Live Link + ZIP', 'Otsevaade + ZIP')}
            </text>
            <text x="812" y="101" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              {pick(lang, 'GitHub Pages daily build', 'GitHub Pages igapäevane järk')}
            </text>
            <text x="812" y="124" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              {pick(lang, 'Bundled JSON offline fallback', 'Võrguühenduseta JSON varukoopia')}
            </text>
            <text x="812" y="147" fontFamily="Archivo, sans-serif" fontSize="13.5" fill="#3d4248">
              {pick(lang, 'Tidy CSV export for audit', 'Puhas CSV eksport auditiks')}
            </text>
          </svg>
        </div>

        {/* Responsive stacked card view on narrow mobile screens (zero tiny-text / horizontal scroll) */}
        <div className="pipeline-mobile-cards" aria-label={pick(lang, 'Four-stage data pipeline', 'Neljasammuline andmetoru')}>
          <div className="pipeline-m-card">
            <div className="pipeline-m-head yellow">
              {pick(lang, '01 · PUBLIC SOURCES', '01 · ALLIKAD')}
            </div>
            <div className="pipeline-m-body">
              <strong>{pick(lang, 'Zero-Key Feeds', 'Võtmevabad vood')}</strong>
              <ul>
                <li>Epoch AI benchmark_data.zip</li>
                <li>OpenRouter /api/v1/models</li>
                <li>Models.dev /api.json ({pick(lang, 'fallback', 'varu')})</li>
                <li>EKI Mõõdupuu (mõõdupuu.eki.ee)</li>
              </ul>
            </div>
          </div>

          <div className="pipeline-m-card">
            <div className="pipeline-m-head cobalt">
              {pick(lang, '02 · AUTOMATION', '02 · AUTOMAATIKA')}
            </div>
            <div className="pipeline-m-body">
              <strong>Python ETL &amp; CI</strong>
              <ul>
                <li>{pick(lang, 'Cron rebuild daily 06:00 UTC', 'Igapäevane uuendus 06:00 UTC')}</li>
                <li>{pick(lang, 'Multi-tier name matching', 'Mitmetasandiline nimesobitus')}</li>
                <li>{pick(lang, 'Client-side live API refresh', 'Reaalaja API värskendus brauseris')}</li>
              </ul>
            </div>
          </div>

          <div className="pipeline-m-card">
            <div className="pipeline-m-head vermilion">
              {pick(lang, '03 · DATA GUARDS', '03 · KONTROLLID')}
            </div>
            <div className="pipeline-m-body">
              <strong>{pick(lang, 'Cleaning & Rules', 'Puhastus & reeglid')}</strong>
              <ul>
                <li>{pick(lang, 'Exclude :free / :batch / :tee', 'Eemalda :free / :batch / :tee')}</li>
                <li>{pick(lang, 'Missing scores = null (≠ 0%)', 'Puuduvad testid = null (≠ 0%)')}</li>
                <li>{pick(lang, '3:1 blended price & Pareto', '3:1 segahind & Pareto arvutus')}</li>
              </ul>
            </div>
          </div>

          <div className="pipeline-m-card">
            <div className="pipeline-m-head black">
              {pick(lang, '04 · PUBLICATION', '04 · VÄLJUND')}
            </div>
            <div className="pipeline-m-body">
              <strong>{pick(lang, 'Live Link + ZIP', 'Otsevaade + ZIP')}</strong>
              <ul>
                <li>{pick(lang, 'GitHub Pages daily build', 'GitHub Pages igapäevane järk')}</li>
                <li>{pick(lang, 'Bundled JSON offline fallback', 'Võrguühenduseta JSON varukoopia')}</li>
                <li>{pick(lang, 'Tidy CSV export for audit', 'Puhas CSV eksport auditiks')}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
