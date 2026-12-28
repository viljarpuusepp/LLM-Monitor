import React, { useCallback, useEffect, useState } from 'react';
import rawSnapshot from '../data/models.json';
import { pick, useLanguage } from '../i18n/lang';
import type { LiveSyncState, MonitorDataset, OpenRouterApiModel } from '../types/llm';
import { mergeLiveOpenRouter } from '../utils/analytics';
import { formatDateFull, scrollToSection } from '../utils/format';
import type {
  BudgetTier,
  FocusedProviderFilter,
  UseCaseId,
} from './data/plans';
import { AdvisorHeader } from './components/AdvisorHeader';
import { AdvisorKpiStrip } from './components/AdvisorKpiStrip';
import { AdvisorSummary } from './components/AdvisorSummary';
import { NeedsRecommender } from './components/NeedsRecommender';
import { QuotaBurnChart } from './components/QuotaBurnChart';
import { PlanNeedsMatrix } from './components/PlanNeedsMatrix';
import { RoutingWorkflowDiagram } from './components/RoutingWorkflowDiagram';

const bundledDataset = rawSnapshot as unknown as MonitorDataset;
const OPENROUTER_LIVE_URL = 'https://openrouter.ai/api/v1/models';

const ADVISOR_TITLES = {
  en: 'Which LLM Should You Choose? — Plan & Quota Advisor',
  et: 'Milline LLM valida? — Tasuta, EDU ja tasuliste pakettide juhend',
};

export const AdvisorApp: React.FC = () => {
  const [lang, setLang] = useLanguage('et', ADVISOR_TITLES);
  const [dataset, setDataset] = useState<MonitorDataset>(bundledDataset);
  const [isStudent, setIsStudent] = useState<boolean>(true);
  const [selectedUseCases, setSelectedUseCases] = useState<UseCaseId[]>(['study-research']);
  const [budget, setBudget] = useState<BudgetTier>('under20');
  const [focusedProvider, setFocusedProvider] = useState<FocusedProviderFilter>('all');
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 700);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleToggleUseCase = useCallback((id: UseCaseId) => {
    setSelectedUseCases((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
  }, []);

  const handleResetUseCases = useCallback(() => {
    setSelectedUseCases(['study-research']);
  }, []);
  const [syncState, setSyncState] = useState<LiveSyncState>({
    status: 'snapshot',
    lastSyncAt: bundledDataset.generatedAt,
    liveModelsSeen: bundledDataset.counts.openRouterCatalogTotal,
    pricesUpdated: 0,
    newModelsDiscovered: 0,
    message: `Salvestatud seis: ${formatDateFull(bundledDataset.generatedAt)}`,
  });

  const runLiveSync = useCallback(async () => {
    setSyncState((prev) => ({ ...prev, status: 'syncing', message: 'Uuendan OpenRouteri hindu…' }));
    try {
      const resp = await fetch(OPENROUTER_LIVE_URL, { headers: { Accept: 'application/json' } });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = (await resp.json()) as { data?: OpenRouterApiModel[] };
      if (!Array.isArray(json.data) || json.data.length === 0) throw new Error('Empty payload');
      const merged = mergeLiveOpenRouter(dataset, json.data);
      setDataset(merged.dataset);
      setSyncState({
        status: 'live',
        lastSyncAt: new Date().toISOString(),
        liveModelsSeen: merged.liveModelsSeen,
        pricesUpdated: merged.pricesUpdated,
        newModelsDiscovered: merged.newModelsDiscovered,
        message: `Live OpenRouter sünk OK (${merged.liveModelsSeen} mudelit)`,
      });
    } catch {
      setSyncState({
        status: 'offline',
        lastSyncAt: dataset.generatedAt,
        liveModelsSeen: dataset.counts.openRouterCatalogTotal,
        pricesUpdated: 0,
        newModelsDiscovered: 0,
        message: `Offline seis (${formatDateFull(dataset.generatedAt)})`,
      });
    }
  }, [dataset]);

  useEffect(() => {
    void runLiveSync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="app-shell">
      <AdvisorHeader
        lang={lang}
        onLangChange={setLang}
        isStudent={isStudent}
        onToggleStudent={setIsStudent}
        generatedAt={dataset.generatedAt}
        syncState={syncState}
        onSync={() => void runLiveSync()}
      />

      <main id="advisor-main">
        <NeedsRecommender
          lang={lang}
          selectedUseCases={selectedUseCases}
          onToggleUseCase={handleToggleUseCase}
          onResetUseCases={handleResetUseCases}
          budget={budget}
          onBudgetChange={setBudget}
          isStudent={isStudent}
          models={dataset.models}
          onFocusProvider={(p) => setFocusedProvider(p)}
        />

        <AdvisorKpiStrip lang={lang} isStudent={isStudent} models={dataset.models} />

        <QuotaBurnChart
          lang={lang}
          models={dataset.models}
          focusedProvider={focusedProvider}
          onFocusProviderChange={setFocusedProvider}
        />

        <PlanNeedsMatrix
          lang={lang}
          isStudent={isStudent}
          models={dataset.models}
          onFocusProvider={(p) => setFocusedProvider(p)}
        />

        <AdvisorSummary
          lang={lang}
          isStudent={isStudent}
          pricedModelCount={dataset.counts.pricedBenchmarked}
        />

        <RoutingWorkflowDiagram lang={lang} isStudent={isStudent} />
      </main>

      {showBackToTop && (
        <button
          type="button"
          className="back-to-top-btn"
          aria-label={pick(lang, 'Jump back to 01 Plan Picker', 'Tagasi 01 paketi valija juurde')}
          onClick={() => scrollToSection('recommender')}
        >
          {pick(lang, '↑ 01 Picker', '↑ 01 Valija')}
        </button>
      )}

      <footer className="site-footer has-back-to-top">
        <div>
          <strong>{pick(lang, 'Which LLM Should You Choose?', 'Milline LLM valida?')}</strong> —{' '}
          {pick(
            lang,
            'standalone edition for LTAT.02.008 · Viljar Puusepp (961250). Plan & EDU pricing verified Dec 2026. Live model data: Epoch AI ECI + OpenRouter API',
            'eraldi versioon LTAT.02.008 projekti raames · Viljar Puusepp (961250). Pakettide ja EDU-pakkumiste seis: detsember 2026. Automaatsed mudeliandmed: Epoch AI ECI + OpenRouter API'
          )}{' '}
          ({formatDateFull(dataset.generatedAt, lang)}).
        </div>
        <div className="footer-links">
          <a href={`./index.html?lang=${lang}`}>
            {pick(lang, 'FrontierLens Observatory', 'FrontierLens vaatleja')}
          </a>
          <a href="./seletuskiri-advisor.html" target="_blank" rel="noopener noreferrer">
            Seletuskiri &amp; CVI
          </a>
          <a href="https://epoch.ai/benchmarks" target="_blank" rel="noopener noreferrer">
            Epoch AI
          </a>
          <a href="https://openrouter.ai/models" target="_blank" rel="noopener noreferrer">
            OpenRouter API
          </a>
          <a
            href={dataset.sourceUrls.ekiMoodupuu ?? 'https://xn--mdupuu-pxaa.eki.ee/'}
            target="_blank"
            rel="noopener noreferrer"
          >
            EKI Mõõdupuu (mõõdupuu.eki.ee)
          </a>
        </div>
      </footer>
    </div>
  );
};
