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
    <header className="top-header">
      <a href="#advisor-main" className="skip-link">
        {pick(lang, 'Skip to main content', 'Liigu põhisisu juurde')}
      </a>
      <div className="masthead-utility">
        <div className="masthead-edition">
          {pick(
            lang,
            'University of Tartu · LTAT.02.008 · Practical LLM Plan & Limit Advisor',
            'Tartu Ülikool · LTAT.02.008 · Praktiline LLM paketi- ja limiidijuhend'
          )}
        </div>

        <div className="header-actions">
          <LanguageSwitch lang={lang} onChange={onLangChange} />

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
                ? 'Live API'
                : pick(lang, 'Refresh prices', 'Uuenda hinnad')}
            </span>
          </button>

          <nav
            aria-label={pick(lang, 'Primary navigation', 'Peamenüü')}
            style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 8 }}
          >
            <a href={`./index.html?lang=${lang}`} className="btn btn-primary">
              <span>← FrontierLens</span>
            </a>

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
              <span>{pick(lang, 'Report & CVI (ET)', 'Seletuskiri & CVI')}</span>
              <ExternalLinkIcon size={12} />
            </a>
          </nav>
        </div>
      </div>

      <div className="masthead-main">
        <div>
          <p className="masthead-kicker">
            {pick(
              lang,
              'Free, EDU & Paid Plan Comparison (Dec 2026)',
              'Tasuta, EDU ja tasuliste pakettide võrdlus (dets 2026)'
            )}
          </p>
          <h1 className="h1-title">
            {pick(lang, 'Which LLM Should You Choose?', 'Milline LLM valida?')}
          </h1>
        </div>
        <p className="header-lead">
          {pick(
            lang,
            'A practical guide answering two questions: which free, EDU, or paid plan fits your needs, and which model inside that plan keeps your usage limit from running out too fast.',
            'Praktiline juhend vastab kahele küsimusele: milline tasuta, EDU-soodustusega või tasuline pakett vastab sinu vajadustele ning millist mudelit paketi sees kasutada, et limiit liiga kiiresti otsa ei saaks.'
          )}
        </p>
      </div>
    </header>
  );
};
