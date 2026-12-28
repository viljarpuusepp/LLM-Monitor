import React from 'react';
import { ExternalLinkIcon, SyncIcon } from '../../components/Icons';
import { LanguageSwitch, type Lang, pick } from '../../i18n/lang';
import type { LiveSyncState } from '../../types/llm';
import { formatDateFull } from '../../utils/format';

interface AdvisorHeaderProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  isStudent: boolean;
  onToggleStudent: (val: boolean) => void;
  generatedAt: string;
  syncState: LiveSyncState;
  onSync: () => void;
}

export const AdvisorHeader: React.FC<AdvisorHeaderProps> = ({
  lang,
  onLangChange,
  isStudent,
  onToggleStudent,
  generatedAt,
  syncState,
  onSync,
}) => {
  return (
    <header>
      <a href="#advisor-main" className="skip-link">
        {pick(lang, 'Skip to main content', 'Liigu põhisisu juurde')}
      </a>

      <div className="overhead-bar advisor-overhead-bar">
        <div className="overhead-top-row">
          <a href="#recommender" className="brand-lockup">
            <span className="gate-mark" aria-hidden="true">PA</span>
            <span>{pick(lang, 'Plan Advisor', 'Paketijuhend')}</span>
          </a>

          <div className="mobile-row1-utils">
            <button
              type="button"
              className="btn mobile-compact-pill"
              onClick={onSync}
              disabled={syncState.status === 'syncing'}
              title={`${pick(lang, 'Snapshot', 'Andmete seis')}: ${formatDateFull(generatedAt, lang)} · ${syncState.message}`}
            >
              <SyncIcon size={12} className={syncState.status === 'syncing' ? 'spin' : undefined} />
              <span>{syncState.status === 'live' ? 'LIVE' : pick(lang, 'Sync', 'Uuenda')}</span>
            </button>
            <LanguageSwitch lang={lang} onChange={onLangChange} />
            <a href={`./index.html?lang=${lang}`} className="oh-nav-link cta-link mobile-pin-cta">
              ← FL
            </a>
          </div>
        </div>

        <div className="overhead-nav-wrap">
          <nav
            className="overhead-nav"
            aria-label={pick(lang, 'Primary navigation', 'Peamenüü')}
          >
            <a href="#recommender" className="oh-nav-link active">
              {pick(lang, '01 Picker', '01 Valija')}
            </a>
            <a href="#burn-chart" className="oh-nav-link">
              {pick(lang, '02 Burn Rate', '02 Limiit')}
            </a>
            <a href="#plan-matrix" className="oh-nav-link">
              {pick(lang, '03 Matrix', '03 Maatriks')}
            </a>
            <a href="#routing-section" className="oh-nav-link">
              {pick(lang, '04 Strategy', '04 Strateegia')}
            </a>
            <a href={`./index.html?lang=${lang}`} className="oh-nav-link cta-link desktop-nav-cta">
              ← FrontierLens
            </a>
            <a
              href="./seletuskiri-advisor.html"
              target="_blank"
              rel="noopener noreferrer"
              className="oh-nav-link mobile-only-cvi"
            >
              CVI ↗
            </a>
          </nav>
          <span className="nav-scroll-arrow" aria-hidden="true">›</span>
        </div>

        <div className="overhead-right">
          <button
            type="button"
            className="btn"
            onClick={onSync}
            disabled={syncState.status === 'syncing'}
            title={`${pick(lang, 'Snapshot', 'Andmete seis')}: ${formatDateFull(generatedAt, lang)} · ${syncState.message}`}
          >
            <SyncIcon size={13} className={syncState.status === 'syncing' ? 'spin' : undefined} />
            <span>
              {syncState.status === 'live'
                ? 'LIVE API'
                : pick(lang, 'Sync', 'Uuenda')}
            </span>
          </button>

          <LanguageSwitch lang={lang} onChange={onLangChange} />

          <a
            href="./seletuskiri-advisor.html"
            target="_blank"
            rel="noopener noreferrer"
            className="btn"
            title={pick(
              lang,
              'Explanatory CVI & methodology report (Estonian)',
              'Visuaalne CVI ja metoodika seletuskiri (eesti keeles)'
            )}
          >
            <span>CVI</span>
            <ExternalLinkIcon size={11} />
          </a>
        </div>
      </div>

      {/* Dark control strip housing EDU / Standard status toggle */}
      <div className="dark-filter-strip advisor-dark-strip">
        <div className="edu-switch-wrap">
          <span className="edu-switch-label">{pick(lang, 'Status', 'Staatus')}</span>
          <div className="segmented" role="group" aria-label={pick(lang, 'User status', 'Kasutaja staatus')}>
            <button
              type="button"
              aria-pressed={isStudent}
              className={`seg-btn ${isStudent ? 'active' : ''}`}
              onClick={() => onToggleStudent(true)}
            >
              {pick(lang, 'Student / EDU', 'Tudeng / EDU')}
            </button>
            <button
              type="button"
              aria-pressed={!isStudent}
              className={`seg-btn ${!isStudent ? 'active' : ''}`}
              onClick={() => onToggleStudent(false)}
            >
              {pick(lang, 'Standard', 'Tavakasutaja')}
            </button>
          </div>
        </div>

        <span className="mono" style={{ fontSize: 12, color: '#e4e7eb' }}>
          {pick(
            lang,
            'Free, EDU & Paid LLM Plans · Dec 2026',
            'Tasuta, EDU ja tasuliste pakettide võrdlus · dets 2026'
          )}
        </span>
      </div>
    </header>
  );
};
