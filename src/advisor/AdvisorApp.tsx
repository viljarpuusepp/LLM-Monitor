import React, { useCallback, useEffect, useState } from 'react';
import rawSnapshot from '../data/models.json';
import type { LiveSyncState, MonitorDataset, OpenRouterApiModel } from '../types/llm';
import { mergeLiveOpenRouter } from '../utils/analytics';
import { formatDateFull } from '../utils/format';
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

export const AdvisorApp: React.FC = () => {
  const [dataset, setDataset] = useState<MonitorDataset>(bundledDataset);
  const [isStudent, setIsStudent] = useState<boolean>(true);
  const [selectedUseCases, setSelectedUseCases] = useState<UseCaseId[]>(['study-research']);
  const [budget, setBudget] = useState<BudgetTier>('under20');
  const [focusedProvider, setFocusedProvider] = useState<FocusedProviderFilter>('all');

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
        isStudent={isStudent}
        onToggleStudent={setIsStudent}
        generatedAt={dataset.generatedAt}
        syncState={syncState}
        onSync={() => void runLiveSync()}
      />

      <main>
        <AdvisorKpiStrip isStudent={isStudent} models={dataset.models} />

        <AdvisorSummary
          isStudent={isStudent}
          pricedModelCount={dataset.counts.pricedBenchmarked}
        />

        <NeedsRecommender
          selectedUseCases={selectedUseCases}
          onToggleUseCase={handleToggleUseCase}
          onResetUseCases={handleResetUseCases}
          budget={budget}
          onBudgetChange={setBudget}
          isStudent={isStudent}
          models={dataset.models}
          onFocusProvider={(p) => setFocusedProvider(p)}
        />

        <QuotaBurnChart
          models={dataset.models}
          focusedProvider={focusedProvider}
          onFocusProviderChange={setFocusedProvider}
        />

        <PlanNeedsMatrix
          isStudent={isStudent}
          models={dataset.models}
          onFocusProvider={(p) => setFocusedProvider(p)}
        />

        <RoutingWorkflowDiagram />
      </main>

      <footer className="site-footer">
        <div>
          <strong>Milline LLM valida?</strong> — eraldi versioon LTAT.02.008 projekti raames.
          Pakettide ja EDU-pakkumiste seis: <span className="mono">detsember 2026</span>.
          Automaatsed mudeliandmed: Epoch AI ECI + OpenRouter API (
          {formatDateFull(dataset.generatedAt)}).
        </div>
        <div className="footer-links">
          <a href="./index.html">FrontierLens vaatleja</a>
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
