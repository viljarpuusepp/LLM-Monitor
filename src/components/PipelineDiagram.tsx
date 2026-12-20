import React from 'react';

export const PipelineDiagram: React.FC = () => {
  return (
    <section className="editorial-section" aria-labelledby="pipeline-heading">
      <div className="eyebrow">Fig. 4 / Automated Pipeline</div>
      <h2 id="pipeline-heading" className="h2-title" style={{ marginTop: 6 }}>
        New releases and price shifts enter the monitor without manual curation
      </h2>
      <p className="section-subtitle">
        A daily GitHub Actions workflow rebuilds the verified benchmark snapshot, while the browser
        syncs live against OpenRouter&apos;s public API on load. An embedded snapshot keeps the ZIP
        archive functional offline.
      </p>

      <div className="figure-plate">
        <div className="pipeline-svg-wrap">
          <svg
            className="pipeline-svg"
            viewBox="0 0 1000 170"
            role="img"
            aria-label="Four-stage technical architecture diagram from public APIs through normalization and quality checks to the live dashboard"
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

            {/* Stage 1 */}
            <rect x="8" y="18" width="218" height="132" rx="2" fill="#f6f4ef" stroke="#b9b1a2" strokeWidth="1" />
            <line x1="8" y1="42" x2="226" y2="42" stroke="#dcd6ca" strokeWidth="1" />
            <text x="22" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#1d4e89">
              01 · PUBLIC SOURCES
            </text>
            <text x="22" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              Zero-Key Feeds
            </text>
            <text x="22" y="88" fontFamily="IBM Plex Sans, sans-serif" fontSize="11" fill="#4a463f">
              Epoch AI benchmark_data.zip
            </text>
            <text x="22" y="106" fontFamily="IBM Plex Sans, sans-serif" fontSize="11" fill="#4a463f">
              OpenRouter /api/v1/models
            </text>
            <text x="22" y="124" fontFamily="IBM Plex Sans, sans-serif" fontSize="11" fill="#4a463f">
              Models.dev /api.json (fallback)
            </text>
            <text x="22" y="142" fontFamily="IBM Plex Sans, sans-serif" fontSize="11" fill="#4a463f">
              EKI Mõõdupuu (mõõdupuu.eki.ee)
            </text>

            <line x1="226" y1="84" x2="262" y2="84" stroke="#161616" strokeWidth="1.3" markerEnd="url(#schArrow)" />

            {/* Stage 2 */}
            <rect x="264" y="18" width="218" height="132" rx="2" fill="#f6f4ef" stroke="#b9b1a2" strokeWidth="1" />
            <line x1="264" y1="42" x2="482" y2="42" stroke="#dcd6ca" strokeWidth="1" />
            <text x="278" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#c84b31">
              02 · AUTOMATION
            </text>
            <text x="278" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              Python ETL &amp; Daily CI
            </text>
            <text x="278" y="90" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              Cron rebuild daily at 06:00 UTC
            </text>
            <text x="278" y="110" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              Multi-tier name normalization
            </text>
            <text x="278" y="130" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              Client-side live API refresh
            </text>

            <line x1="482" y1="84" x2="518" y2="84" stroke="#161616" strokeWidth="1.3" markerEnd="url(#schArrow)" />

            {/* Stage 3 */}
            <rect x="520" y="18" width="218" height="132" rx="2" fill="#f6f4ef" stroke="#b9b1a2" strokeWidth="1" />
            <line x1="520" y1="42" x2="738" y2="42" stroke="#dcd6ca" strokeWidth="1" />
            <text x="534" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#b57c14">
              03 · DATA GUARDS
            </text>
            <text x="534" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              Cleaning &amp; Rules
            </text>
            <text x="534" y="90" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              Exclude :free / :batch / :tee SKUs
            </text>
            <text x="534" y="110" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              Keep missing scores null (≠ 0%)
            </text>
            <text x="534" y="130" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              3:1 blended price &amp; Pareto calc
            </text>

            <line x1="738" y1="84" x2="774" y2="84" stroke="#161616" strokeWidth="1.3" markerEnd="url(#schArrow)" />

            {/* Stage 4 */}
            <rect x="776" y="18" width="216" height="132" rx="2" fill="#ffffff" stroke="#161616" strokeWidth="1.5" />
            <line x1="776" y1="42" x2="992" y2="42" stroke="#161616" strokeWidth="1" />
            <text x="790" y="34" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" fill="#161616">
              04 · PUBLICATION
            </text>
            <text x="790" y="66" fontFamily="Newsreader, Georgia, serif" fontSize="14.5" fontWeight="600" fill="#161616">
              Live Link + ZIP
            </text>
            <text x="790" y="90" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              GitHub Pages or Vercel static build
            </text>
            <text x="790" y="110" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              Bundled JSON offline fallback
            </text>
            <text x="790" y="130" fontFamily="IBM Plex Sans, sans-serif" fontSize="11.5" fill="#4a463f">
              Tidy CSV export for audit
            </text>
          </svg>
        </div>
      </div>
    </section>
  );
};
