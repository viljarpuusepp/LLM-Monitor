import React, { useEffect, useState } from 'react';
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

const SECTION_IDS = [
  'pareto-section',
  'superpowers-section',
  'matrix-section',
  'radar-section',
  'pipeline-section',
] as const;

type SectionId = (typeof SECTION_IDS)[number];

export const Header: React.FC<HeaderProps> = ({
  lang,
  onLangChange,
  generatedAt,
  syncState,
  syncMessage,
  onSync,
}) => {
  const [offlineDismissed, setOfflineDismissed] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>('pareto-section');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id as SectionId);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.05, 0.25, 0.5] }
    );

    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const pillClass =
    syncState.status === 'live'
      ? 'status-pill live'
      : syncState.status === 'syncing'
        ? 'status-pill syncing'
        : 'status-pill offline';

  const navItems: Array<{ id: SectionId; label: string }> = [
    { id: 'pareto-section', label: pick(lang, '01 Pareto', '01 Pareto') },
    { id: 'superpowers-section', label: pick(lang, '02 Powers', '02 Suurriigid') },
    { id: 'matrix-section', label: pick(lang, '03 Matrix', '03 Maatriks') },
    { id: 'radar-section', label: pick(lang, '04 Radar', '04 Radar') },
    { id: 'pipeline-section', label: pick(lang, '05 Pipeline', '05 Toru') },
  ];

  return (
    <header>
      <a href="#main-content" className="skip-link">
        {pick(lang, 'Skip to main content', 'Liigu põhisisu juurde')}
      </a>

      <div className="overhead-bar">
        <div className="overhead-left">
          <a href="#pareto-section" className="brand-lockup">
            <span className="gate-mark" aria-hidden="true">FL</span>
            <span>FrontierLens</span>
          </a>

          <nav
            className="overhead-nav"
            aria-label={pick(lang, 'Primary navigation', 'Peamenüü')}
          >
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`oh-nav-link ${isActive ? 'active' : ''}`}
                  aria-current={isActive ? 'location' : undefined}
                >
                  {item.label}
                </a>
              );
            })}
            <a href={`./advisor.html?lang=${lang}`} className="oh-nav-link cta-link">
              {pick(lang, 'Advisor →', 'Paketijuhend →')}
            </a>
          </nav>
        </div>

        <div className="overhead-right">
          <div className="sync-popover-wrap">
            <button
              type="button"
              className={pillClass}
              aria-expanded={syncOpen}
              aria-controls="sync-details-popover"
              onClick={() => setSyncOpen((prev) => !prev)}
            >
              <span className="status-dot" aria-hidden="true" />
              <span>
                {syncState.status === 'syncing' && pick(lang, 'SYNCING…', 'SÜNGIN…')}
                {syncState.status === 'live' &&
                  pick(
                    lang,
                    `LIVE · ${syncState.liveModelsSeen} API`,
                    `OTSE · ${syncState.liveModelsSeen} API`
                  )}
                {(syncState.status === 'snapshot' || syncState.status === 'idle') &&
                  formatDateFull(generatedAt, lang)}
                {syncState.status === 'offline' && pick(lang, 'OFFLINE', 'VÕRGUTA')}
              </span>
            </button>

            {syncOpen && (
              <div
                id="sync-details-popover"
                className="sync-popover"
                role="dialog"
                aria-label={pick(lang, 'Live API sync status details', 'Live API sünkroonimise detailid')}
              >
                <div className="sync-popover-title">
                  {pick(lang, 'Data Sync Status', 'Andmete sünkroonimise seis')}
                </div>
                <p className="sync-popover-body">{syncMessage}</p>
                <div className="sync-popover-meta mono">
                  {pick(lang, 'Snapshot:', 'Andmekoopia:')} {formatDateFull(generatedAt, lang)}
                </div>
                <div className="sync-popover-actions">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setOfflineDismissed(false);
                      onSync();
                    }}
                    disabled={syncState.status === 'syncing'}
                  >
                    {pick(lang, 'Retry sync', 'Uuenda nüüd')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setSyncOpen(false)}
                  >
                    {pick(lang, 'Close', 'Sulge')}
                  </button>
                </div>
              </div>
            )}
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
            <span>{pick(lang, 'Sync', 'Uuenda')}</span>
          </button>

          <LanguageSwitch lang={lang} onChange={onLangChange} />

          <a
            href="./seletuskiri.html"
            target="_blank"
            rel="noopener noreferrer"
            className="btn"
          >
            <span>{pick(lang, 'CVI (ET)', 'CVI')}</span>
            <ExternalLinkIcon size={11} />
          </a>
        </div>
      </div>

      {syncState.status === 'offline' && !offlineDismissed && (
        <div className="offline-notice" role="status" aria-live="polite">
          <span>
            <strong>{pick(lang, 'Offline mode:', 'Võrguühenduseta režiim:')}</strong>{' '}
            {pick(
              lang,
              `Could not reach OpenRouter live API. Showing cached snapshot from ${formatDateFull(generatedAt, 'en')}.`,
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
    </header>
  );
};
