import React, { useState } from 'react';
import type { LiveSyncState } from '../types/llm';
import { LanguageSwitch, type Lang, pick } from '../i18n/lang';
import { formatDateFull } from '../utils/format';
import { ExternalLinkIcon, SyncIcon } from './Icons';

interface HeaderProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  generatedAt: string;
  syncState: LiveSyncState;
  syncMessage: string;
  onSync: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  onLangChange,
  generatedAt,
  syncState,
  syncMessage,
  onSync,
}) => {
  const [offlineDismissed, setOfflineDismissed] = useState(false);

  const pillClass =
    syncState.status === 'live'
      ? 'status-pill live'
      : syncState.status === 'syncing'
        ? 'status-pill syncing'
        : 'status-pill offline';

  return (
    <header className="top-header">
      <a href="#main-content" className="skip-link">
        {pick(lang, 'Skip to main content', 'Liigu põhisisu juurde')}
      </a>

      <div className="masthead-utility">
        <div className="masthead-edition">
          {pick(
            lang,
            'University of Tartu · LTAT.02.008 Data Visualization · Live Observatory',
            'Tartu Ülikool · LTAT.02.008 Andmete visualiseerimine · Reaalaja vaatleja'
          )}
        </div>

        <div className="header-actions">
          <LanguageSwitch lang={lang} onChange={onLangChange} />

          <div
            className={pillClass}
            title={syncMessage}
            role="status"
            aria-live="polite"
          >
            <span className="status-dot" aria-hidden="true" />
            <span>
              {syncState.status === 'syncing' &&
                pick(lang, 'Syncing OpenRouter…', 'Sünkroniseerin OpenRouter…')}
              {syncState.status === 'live' &&
                pick(
                  lang,
                  `Live · ${syncState.liveModelsSeen} models${syncState.pricesUpdated > 0 ? ` · ${syncState.pricesUpdated} updated` : ''}${syncState.newModelsDiscovered > 0 ? ` (+${syncState.newModelsDiscovered} new)` : ''}`,
                  `Live · ${syncState.liveModelsSeen} mudelit${syncState.pricesUpdated > 0 ? ` · ${syncState.pricesUpdated} uuend.` : ''}${syncState.newModelsDiscovered > 0 ? ` (+${syncState.newModelsDiscovered} uut)` : ''}`
                )}
              {(syncState.status === 'snapshot' || syncState.status === 'idle') &&
                `${pick(lang, 'Snapshot', 'Seis')} · ${formatDateFull(generatedAt, lang)}`}
              {syncState.status === 'offline' &&
                `${pick(lang, 'Offline', 'Võrguühenduseta')} · ${formatDateFull(generatedAt, lang)}`}
            </span>
          </div>

          <button
            type="button"
            className="btn"
            onClick={() => {
              setOfflineDismissed(false);
              onSync();
            }}
            disabled={syncState.status === 'syncing'}
          >
            <SyncIcon size={13} className={syncState.status === 'syncing' ? 'spin' : undefined} />
            <span>{pick(lang, 'Refresh API', 'Uuenda API')}</span>
          </button>

          <nav
            aria-label={pick(lang, 'Primary navigation', 'Peamenüü')}
            style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 8 }}
          >
            <a href={`./advisor.html?lang=${lang}`} className="btn btn-primary">
              <span>{pick(lang, 'Plan Advisor →', 'Paketijuhend →')}</span>
            </a>

            <a
              href="./seletuskiri.html"
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
              title={pick(
                lang,
                'Explanatory CVI & methodology report (Estonian)',
                'Visuaalne CVI ja metoodika seletuskiri (eesti keeles)'
              )}
            >
              <span>{pick(lang, 'Report & CVI (ET)', 'Seletuskiri & CVI')}</span>
              <ExternalLinkIcon size={12} />
            </a>
          </nav>
        </div>
      </div>

      {syncState.status === 'offline' && !offlineDismissed && (
        <div className="offline-notice" role="status" aria-live="polite">
          <span>
            <strong>{pick(lang, 'Offline mode:', 'Võrguühenduseta režiim:')}</strong>{' '}
            {pick(
              lang,
              `Could not reach OpenRouter live API. Showing verified cached snapshot from ${formatDateFull(generatedAt, 'en')}.`,
              `OpenRouteri reaalaja API ei vastanud. Kuvatakse kinnitatud varukoopia seisuga ${formatDateFull(generatedAt, 'et')}.`
            )}
          </span>
          <span className="offline-notice-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setOfflineDismissed(false);
                onSync();
              }}
            >
              {pick(lang, 'Retry live sync', 'Proovi uuesti')}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setOfflineDismissed(true)}
            >
              {pick(lang, 'Dismiss', 'Sulge')}
            </button>
          </span>
        </div>
      )}

      <div className="masthead-main">
        <div>
          <p className="masthead-kicker">
            {pick(
              lang,
              'LLM Capability, Pricing & Geopolitics',
              'Keelemudelite võimekus, hind ja geopoliitika'
            )}
          </p>
          <h1 className="h1-title">FrontierLens</h1>
        </div>
        <p className="header-lead">
          {pick(
            lang,
            'An automated monitor comparing audited intelligence benchmarks, API token costs, and the global balance of open-weight and closed-weight language models.',
            'Automaatne vaatleja, mis võrdleb auditeeritud võimekusteste, API tokenihindu ning avatud ja suletud kaaludega keelemudelite globaalset jõuvahekorda.'
          )}
        </p>
      </div>

      <nav
        className="section-jump-nav"
        aria-label={pick(lang, 'Jump to dashboard section', 'Liigu töölaua jaotisesse')}
      >
        <a href="#summary-section">{pick(lang, 'Summary', 'Kokkuvõte')}</a>
        <a href="#pareto-section">{pick(lang, 'Fig. 1 Pareto', 'Joonis 1 Pareto')}</a>
        <a href="#superpowers-section">{pick(lang, 'Fig. 2 Superpowers', 'Joonis 2 Suurriigid')}</a>
        <a href="#matrix-section">{pick(lang, 'Fig. 3 Matrix', 'Joonis 3 Maatriks')}</a>
        <a href="#radar-section">{pick(lang, 'Fig. 4 Radar', 'Joonis 4 Radar')}</a>
        <a href="#pipeline-section">{pick(lang, 'Fig. 5 Pipeline', 'Joonis 5 Andmetoru')}</a>
      </nav>
    </header>
  );
};
