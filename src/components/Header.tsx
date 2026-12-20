import React from 'react';
import type { LiveSyncState } from '../types/llm';
import { formatDateFull } from '../utils/format';
import { ExternalLinkIcon, SyncIcon } from './Icons';

interface HeaderProps {
  generatedAt: string;
  syncState: LiveSyncState;
  onSync: () => void;
}

export const Header: React.FC<HeaderProps> = ({ generatedAt, syncState, onSync }) => {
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
          University of Tartu · LTAT.02.008 Data Visualization · Live Observatory
        </div>

        <div className="header-actions">
          <div className={pillClass} title={syncState.message}>
            <span className="status-dot" />
            <span>
              {syncState.status === 'syncing' && 'Syncing OpenRouter…'}
              {syncState.status === 'live' &&
                `Live · ${syncState.liveModelsSeen} models${syncState.newModelsDiscovered > 0 ? ` (+${syncState.newModelsDiscovered} new)` : ''}`}
              {(syncState.status === 'snapshot' || syncState.status === 'idle') &&
                `Snapshot · ${formatDateFull(generatedAt)}`}
              {syncState.status === 'offline' && `Offline · ${formatDateFull(generatedAt)}`}
            </span>
          </div>

          <button
            type="button"
            className="btn"
            onClick={onSync}
            disabled={syncState.status === 'syncing'}
          >
            <SyncIcon size={13} className={syncState.status === 'syncing' ? 'spin' : undefined} />
            <span>Refresh API</span>
          </button>

          <a
            href="./seletuskiri.html"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            <span>Seletuskiri &amp; CVI (ET)</span>
            <ExternalLinkIcon size={12} />
          </a>
        </div>
      </div>

      <div className="masthead-main">
        <div>
          <p className="masthead-kicker">LLM Capability, Pricing &amp; Geopolitics</p>
          <h1 className="h1-title">FrontierLens</h1>
        </div>
        <p className="header-lead">
          An automated monitor comparing audited intelligence benchmarks, API token costs, and the
          global balance of open-weight and closed-weight language models.
        </p>
      </div>
    </header>
  );
};
