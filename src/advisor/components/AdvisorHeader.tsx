import React from 'react';
import { ExternalLinkIcon, SyncIcon } from '../../components/Icons';
import type { LiveSyncState } from '../../types/llm';
import { formatDateFull } from '../../utils/format';

interface AdvisorHeaderProps {
  isStudent: boolean;
  onToggleStudent: (val: boolean) => void;
  generatedAt: string;
  syncState: LiveSyncState;
  onSync: () => void;
}

export const AdvisorHeader: React.FC<AdvisorHeaderProps> = ({
  isStudent,
  onToggleStudent,
  generatedAt,
  syncState,
  onSync,
}) => {
  return (
    <header className="top-header">
      <div className="masthead-utility">
        <div className="masthead-edition">
          Tartu Ülikool · LTAT.02.008 · Praktiline LLM paketi- ja limiidijuhend
        </div>

        <div className="header-actions">
          <div className="edu-switch-wrap">
            <span className="edu-switch-label">Staatus</span>
            <div className="segmented" role="group" aria-label="Kasutaja staatus">
              <button
                type="button"
                className={`seg-btn ${isStudent ? 'active' : ''}`}
                onClick={() => onToggleStudent(true)}
              >
                Tudeng / EDU
              </button>
              <button
                type="button"
                className={`seg-btn ${!isStudent ? 'active' : ''}`}
                onClick={() => onToggleStudent(false)}
              >
                Tavakasutaja
              </button>
            </div>
          </div>

          <button
            type="button"
            className="btn"
            onClick={onSync}
            disabled={syncState.status === 'syncing'}
            title={`Andmete seis: ${formatDateFull(generatedAt)} · ${syncState.message}`}
          >
            <SyncIcon size={13} className={syncState.status === 'syncing' ? 'spin' : undefined} />
            <span>{syncState.status === 'live' ? 'Live API' : 'Uuenda hinnad'}</span>
          </button>

          <a href="./index.html" className="btn">
            <span>← FrontierLens</span>
          </a>

          <a
            href="./seletuskiri-advisor.html"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            <span>Seletuskiri &amp; CVI</span>
            <ExternalLinkIcon size={12} />
          </a>
        </div>
      </div>

      <div className="masthead-main">
        <div>
          <p className="masthead-kicker">Tasuta, EDU ja tasuliste pakettide võrdlus (dets 2026)</p>
          <h1 className="h1-title">Milline LLM valida?</h1>
        </div>
        <p className="header-lead">
          Praktiline juhend vastab kahele küsimusele: milline tasuta, EDU-soodustusega või tasuline
          pakett vastab sinu vajadustele ning millist mudelit paketi sees kasutada, et limiit liiga
          kiiresti otsa ei saaks.
        </p>
      </div>
    </header>
  );
};
