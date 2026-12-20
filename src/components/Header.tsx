import React from 'react';
import type { LiveSyncState } from '../types/llm';
import { LanguageSwitch, type Lang, pick } from '../i18n/lang';
import { formatDateFull } from '../utils/format';
import { ExternalLinkIcon, SyncIcon } from './Icons';

interface HeaderProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  generatedAt: string;
  syncState: LiveSyncState;
  onSync: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  onLangChange,
  generatedAt,
  syncState,
  onSync,
}) => {
  const pillClass =
    syncState.status === 'live'
      ? 'status-pill live'
      : syncState.status === 'syncing'
        ? 'status-pill syncing'
        : 'status-pill offline';

  return (
    <header className="top-header">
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

          <div className={pillClass} title={syncState.message}>
            <span className="status-dot" />
            <span>
              {syncState.status === 'syncing' &&
                pick(lang, 'Syncing OpenRouter…', 'Sünkroniseerin OpenRouter…')}
              {syncState.status === 'live' &&
                pick(
                  lang,
                  `Live · ${syncState.liveModelsSeen} models${syncState.newModelsDiscovered > 0 ? ` (+${syncState.newModelsDiscovered} new)` : ''}`,
                  `Live · ${syncState.liveModelsSeen} mudelit${syncState.newModelsDiscovered > 0 ? ` (+${syncState.newModelsDiscovered} uut)` : ''}`
                )}
              {(syncState.status === 'snapshot' || syncState.status === 'idle') &&
                `${pick(lang, 'Snapshot', 'Seis')} · ${formatDateFull(generatedAt)}`}
              {syncState.status === 'offline' &&
                `${pick(lang, 'Offline', 'Võrguühenduseta')} · ${formatDateFull(generatedAt)}`}
            </span>
          </div>

          <button
            type="button"
            className="btn"
            onClick={onSync}
            disabled={syncState.status === 'syncing'}
          >
            <SyncIcon size={13} className={syncState.status === 'syncing' ? 'spin' : undefined} />
            <span>{pick(lang, 'Refresh API', 'Uuenda API')}</span>
          </button>

          <a href={`./advisor.html?lang=${lang}`} className="btn">
            <span>{pick(lang, 'Plan Advisor →', 'Paketijuhend →')}</span>
          </a>

          <a
            href="./seletuskiri.html"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            <span>{pick(lang, 'Report & CVI (ET)', 'Seletuskiri & CVI')}</span>
            <ExternalLinkIcon size={12} />
          </a>
        </div>
      </div>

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
    </header>
  );
};
