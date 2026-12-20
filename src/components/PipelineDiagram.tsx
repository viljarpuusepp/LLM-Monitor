import React from 'react';
import { type Lang, pick } from '../i18n/lang';

interface PipelineDiagramProps {
  lang: Lang;
}

export const PipelineDiagram: React.FC<PipelineDiagramProps> = ({ lang }) => {
  return (
    <section className="editorial-section" aria-labelledby="pipeline-heading">
      <div className="eyebrow">
        {pick(lang, 'Fig. 4 / Automated Pipeline', 'Joonis 4 / Automaatne andmetoru')}
      </div>
      <h2 id="pipeline-heading" className="h2-title" style={{ marginTop: 6 }}>
        {pick(
          lang,
          'New releases and price shifts enter the monitor without manual curation',
          'Uued mudelid ja hinnamuutused lisanduvad monitori ilma käsitsi sisestamata'
        )}
      </h2>
      <p className="section-subtitle">
        {pick(
          lang,
          "A daily GitHub Actions workflow rebuilds the verified benchmark snapshot, while the browser syncs live against OpenRouter's public API on load. An embedded snapshot keeps the ZIP archive functional offline.",
          'Igapäevane GitHub Actions töövoog uuendab testide andmebaasi ning brauser sünkroniseerib OpenRouteri avaliku API-ga. Kaasa pandud varufail hoiab ZIP-arhiivi töös ka võrguühenduseta.'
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
                <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill="#161616" />
              </marker>
            </defs>

            <rect x="8" y="18" width="218" height="132" rx="2" fill="#f6f4ef" stroke="#b9b1a2" strokeWidth="1" />
            <line x1="8" y1="42" x2="226" y2="42" stroke="#dcd6ca" strokeWidth="1" />
            <text x="22" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#1d4e89">
              {pick(lang, '01 · PUBLIC SOURCES', '01 · AVALIKUD ALLIKAD')}
            </text>
            <text x="22" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              {pick(lang, 'Zero-Key Feeds', 'Võtmevabad andmevood')}
            </text>
            <text x="22" y="88" fontFamily="IBM Plex Sans, sans-serif" fontSize="11" fill="#4a463f">
              Epoch AI benchmark_data.zip
            </text>
            <text x="22" y="106" fontFamily="IBM Plex Sans, sans-serif" fontSize="11" fill="#4a463f">
              OpenRouter /api/v1/models
            </text>
            <text x="22" y="124" fontFamily="IBM Plex Sans, sans-serif" fontSize="11" fill="#4a463f">
              Models.dev /api.json ({pick(lang, 'fallback', 'varu')})
            </text>
            <text x="22" y="142" fontFamily="IBM Plex Sans, sans-serif" fontSize="11" fill="#4a463f">
              EKI Mõõdupuu (mõõdupuu.eki.ee)
            </text>

            <line x1="226" y1="84" x2="262" y2="84" stroke="#161616" strokeWidth="1.3" markerEnd="url(#schArrow)" />

            <rect x="264" y="18" width="218" height="132" rx="2" fill="#f6f4ef" stroke="#b9b1a2" strokeWidth="1" />
            <line x1="264" y1="42" x2="482" y2="42" stroke="#dcd6ca" strokeWidth="1" />
            <text x="278" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#c84b31">
              {pick(lang, '02 · AUTOMATION', '02 · AUTOMATISEERIMINE')}
            </text>
            <text x="278" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              {pick(lang, 'Python ETL & Daily CI', 'Python ETL & igapäevane CI')}
            </text>
            <text x="278" y="90" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Cron rebuild daily at 06:00 UTC', 'Automaatne uuendus 06:00 UTC')}
            </text>
            <text x="278" y="110" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Multi-tier name normalization', 'Mitmetasandiline nimesobitamine')}
            </text>
            <text x="278" y="130" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Client-side live API refresh', 'Live API värskendus brauseris')}
            </text>

            <line x1="482" y1="84" x2="518" y2="84" stroke="#161616" strokeWidth="1.3" markerEnd="url(#schArrow)" />

            <rect x="520" y="18" width="218" height="132" rx="2" fill="#f6f4ef" stroke="#b9b1a2" strokeWidth="1" />
            <line x1="520" y1="42" x2="738" y2="42" stroke="#dcd6ca" strokeWidth="1" />
            <text x="534" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#b57c14">
              {pick(lang, '03 · DATA GUARDS', '03 · KVALITEEDIKONTROLL')}
            </text>
            <text x="534" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              {pick(lang, 'Cleaning & Rules', 'Puhastus & reeglid')}
            </text>
            <text x="534" y="90" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Exclude :free / :batch / :tee SKUs', 'Eemalda :free / :batch / :tee aliased')}
            </text>
            <text x="534" y="110" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Keep missing scores null (≠ 0%)', 'Puuduvad testid = null (≠ 0%)')}
            </text>
            <text x="534" y="130" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, '3:1 blended price & Pareto calc', '3:1 segahind & Pareto arvutus')}
            </text>

            <line x1="738" y1="84" x2="774" y2="84" stroke="#161616" strokeWidth="1.3" markerEnd="url(#schArrow)" />

            <rect x="776" y="18" width="216" height="132" rx="2" fill="#ffffff" stroke="#161616" strokeWidth="1.5" />
            <line x1="776" y1="42" x2="992" y2="42" stroke="#161616" strokeWidth="1" />
            <text x="790" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#161616">
              {pick(lang, '04 · PUBLICATION', '04 · VÄLJUND')}
            </text>
            <text x="790" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              {pick(lang, 'Live Link + ZIP', 'Live link + ZIP')}
            </text>
            <text x="790" y="90" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'GitHub Pages or Vercel static build', 'GitHub Pages / Vercel staatiline leht')}
            </text>
            <text x="790" y="110" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Bundled JSON offline fallback', 'Kaasa pandud offline JSON')}
            </text>
            <text x="790" y="130" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              {pick(lang, 'Tidy CSV export for audit', 'Puhas CSV eksport auditiks')}
            </text>
          </svg>
        </div>
      </div>
    </section>
  );
};
