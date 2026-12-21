import React, { useEffect, useRef, useState } from 'react';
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
  const syncWrapRef = useRef<HTMLDivElement | null>(null);
  const syncTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileSyncTriggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRetryRef = useRef<HTMLButtonElement | null>(null);
  const popoverCloseRef = useRef<HTMLButtonElement | null>(null);

  const focusVisibleSyncTrigger = () => {
    if (mobileSyncTriggerRef.current && mobileSyncTriggerRef.current.offsetParent !== null) {
      mobileSyncTriggerRef.current.focus();
    } else {
      syncTriggerRef.current?.focus();
    }
  };

  useEffect(() => {
    const onScrollBottom = () => {
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 48
      ) {
        setActiveSection('pipeline-section');
      }
    };
    window.addEventListener('scroll', onScrollBottom, { passive: true });

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (
            window.innerHeight + window.scrollY >=
            document.documentElement.scrollHeight - 48
          ) {
            setActiveSection('pipeline-section');
            return;
          }
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
          if (visible[0]?.target?.id) {
            setActiveSection(visible[0].target.id as SectionId);
          }
        },
        { rootMargin: '-20% 0px -40% 0px', threshold: [0.05, 0.25, 0.5] }
      );

      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      }
    }
    return () => {
      window.removeEventListener('scroll', onScrollBottom);
      observer?.disconnect();
    };
  }, []);

  // Accessible focus entry, Escape & outside-click dismissal + focus restoration (F1)
  useEffect(() => {
    if (!syncOpen) return;
    // Move focus immediately into popover so Tab never passes through LanguageSwitch on mobile/zoom
    const raf = window.requestAnimationFrame(() => {
      const target =
        popoverRetryRef.current && !popoverRetryRef.current.disabled
          ? popoverRetryRef.current
          : popoverCloseRef.current;
      target?.focus();
    });
    const containsTarget = (node: Node | null): boolean => {
      if (!node) return false;
      return Boolean(
        syncWrapRef.current?.contains(node) || mobileSyncTriggerRef.current?.contains(node)
      );
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setSyncOpen(false);
        focusVisibleSyncTrigger();
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (!containsTarget(e.target as Node)) {
        setSyncOpen(false);
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      if (!containsTarget(e.target as Node)) {
        setSyncOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('focusin', onFocusIn);
    };
  }, [syncOpen]);

  const closeSyncPopover = () => {
    setSyncOpen(false);
    focusVisibleSyncTrigger();
  };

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
    { id: 'pipeline-section', label: pick(lang, '05 Pipeline', '05 Andmetoru') },
  ];

  return (
    <header>
      <a href="#main-content" className="skip-link">
        {pick(lang, 'Skip to main content', 'Liigu põhisisu juurde')}
      </a>

      <div className="overhead-bar">
        <div className="overhead-top-row">
          <a href="#pareto-section" className="brand-lockup">
            <span className="gate-mark" aria-hidden="true">FL</span>
            <span>FrontierLens</span>
          </a>

          {/* Compact mobile-only status & language controls on Row 1 for true 2-row mobile header (F5) */}
          <div className="mobile-row1-utils">
            <button
              ref={mobileSyncTriggerRef}
              type="button"
              className={`${pillClass} mobile-compact-pill`}
              aria-expanded={syncOpen}
              aria-controls="sync-details-popover"
              aria-label={pick(
                lang,
                `Live API status (${syncState.liveModelsSeen} models). Open sync menu`,
                `Reaalaja API olek (${syncState.liveModelsSeen} mudelit). Ava sünk-menüü`
              )}
              onClick={() => setSyncOpen((prev) => !prev)}
            >
              <span className="status-dot" aria-hidden="true" />
              <span>
                {syncState.status === 'syncing'
                  ? '…'
                  : syncState.status === 'offline'
                    ? pick(lang, 'OFFLINE', 'VÕRGUTA')
                    : syncState.status === 'live'
                      ? pick(lang, 'LIVE', 'OTSE')
                      : pick(lang, 'SNAP', 'SEIS')}
              </span>
            </button>
            <LanguageSwitch lang={lang} onChange={onLangChange} />
            <a
              href={`./advisor.html?lang=${lang}`}
              className="oh-nav-link cta-link mobile-pin-cta"
            >
              {pick(lang, 'Advisor →', 'Paketid →')}
            </a>
          </div>
        </div>

        <div className="overhead-nav-wrap">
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
                  onClick={() => setActiveSection(item.id)}
                >
                  {item.label}
                </a>
              );
            })}
            <a
              href={`./advisor.html?lang=${lang}`}
              className="oh-nav-link cta-link desktop-nav-cta"
            >
              {pick(lang, 'Advisor →', 'Paketijuhend →')}
            </a>
          </nav>
          <span className="nav-scroll-arrow" aria-hidden="true">›</span>
        </div>

        {/* Merged LIVE + Sync control + Language + CVI (F10: 9 items total, clean single row in EST & ENG at 1280px) */}
        <div className="overhead-right">
          <div className="sync-popover-wrap" ref={syncWrapRef}>
            <button
              ref={syncTriggerRef}
              type="button"
              className={pillClass}
              aria-expanded={syncOpen}
              aria-controls="sync-details-popover"
              aria-label={pick(lang, 'API sync status and refresh menu', 'API olek ja värskendamise menüü')}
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
              <SyncIcon
                size={12}
                className={syncState.status === 'syncing' ? 'spin' : undefined}
              />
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
                <p className="sync-popover-body" role="status" aria-live="polite">{syncMessage}</p>
                <div className="sync-popover-meta mono">
                  {pick(lang, 'Snapshot:', 'Andmekoopia:')} {formatDateFull(generatedAt, lang)}
                </div>
                <div className="sync-popover-actions">
                  <button
                    ref={popoverRetryRef}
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
                    ref={popoverCloseRef}
                    type="button"
                    className="btn btn-sm"
                    onClick={closeSyncPopover}
                  >
                    {pick(lang, 'Close (Esc)', 'Sulge (Esc)')}
                  </button>
                </div>
                <div className="mobile-popover-cvi-row">
                  <span>{pick(lang, 'Course report:', 'Projekti aruanne:')}</span>
                  <a
                    href="./seletuskiri.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm"
                  >
                    <span>{pick(lang, 'CVI / Report (ET)', 'CVI / Seletuskiri')}</span>
                    <ExternalLinkIcon size={11} />
                  </a>
                </div>
              </div>
            )}
          </div>

          <LanguageSwitch lang={lang} onChange={onLangChange} />

          <a
            href="./seletuskiri.html"
            target="_blank"
            rel="noopener noreferrer"
            className="btn desktop-only-cvi"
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
