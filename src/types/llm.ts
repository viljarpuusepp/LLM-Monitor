export type WeightType = 'open' | 'closed';

export type PriceMetric = 'blended' | 'input' | 'output';

export type MatrixScale = 'raw' | 'relative';

export type MatrixCohort = 'balanced' | 'superpowers' | 'pareto' | 'open' | 'closed';

export type HighlightMode = 'pareto' | 'bloc' | 'weight' | 'lab';

export type RegionBloc =
  | 'USA'
  | 'China'
  | 'EU / Europe'
  | 'UAE & RoW'
  | 'India'
  | 'Russia'
  | 'Unattributed';

export interface BlocSummary {
  bloc: Exclude<RegionBloc, 'Unattributed'>;
  shortCode: string;
  color: string;
  count: number;
  sharePct: number;
  openCount: number;
  closedCount: number;
  openSharePct: number;
  topModel: ModelRecord | null;
  medianPrice: number | null;
  topOrgs: string[];
  hasJointModel: boolean;
  note: string;
}

export interface TimelinePoint {
  period: string;
  usa: number | null;
  usaModel: string | null;
  china: number | null;
  chinaModel: string | null;
  eu: number | null;
  euModel: string | null;
  uae: number | null;
  uaeModel: string | null;
  usaMinusChina: number | null;
  usaMinusEu: number | null;
}

export type EraFilter = 'all' | '2026' | '6m';

export interface BenchmarkDef {
  id: string;
  label: string;
  domain: string;
  description: string;
  sourceName: string;
  coverage: number;
  min: number;
  max: number;
  median: number;
}

export interface EkiDetails {
  overall: number;
  keelenou: number | null;
  termBench: number | null;
  idiomBench: number | null;
  triviaEt2: number | null;
  triviaEt3: number | null;
  bibBench: number | null;
  propagandaResistance: number | null;
}

export interface ModelRecord {
  id: string;
  name: string;
  epochModel: string;
  organization: string;
  country: string;
  releaseDate: string | null;
  weightType: WeightType;
  accessibility: string;
  eci: number;
  eciCiLow: number;
  eciCiHigh: number;
  inputPricePer1M: number | null;
  outputPricePer1M: number | null;
  blendedPricePer1M: number | null;
  priceSource: 'openrouter' | 'models.dev' | 'openrouter-live' | null;
  matchQuality: 'exact' | 'normalized' | null;
  openRouterId: string | null;
  hasFreeTier: boolean;
  contextLength: number | null;
  knowledgeCutoff: string | null;
  benchmarks: Record<string, number | null>;
  benchmarkCount: number;
  ekiDetails?: EkiDetails | null;
  livePriceUpdated?: boolean;
}

export interface OpenRouterRecentModel {
  id: string;
  name: string;
  provider: string;
  created: number | null;
  releaseDate: string | null;
  weightType: WeightType;
  inputPricePer1M: number | null;
  outputPricePer1M: number | null;
  blendedPricePer1M: number | null;
  contextLength: number | null;
  hasFreeTier: boolean;
  matchedEciModel: boolean;
  matchedModelId?: string | null;
  discoveredLive?: boolean;
}

export interface DatasetCounts {
  totalBenchmarked: number;
  pricedBenchmarked: number;
  openWeight: number;
  closedWeight: number;
  openRouterCatalogTotal: number;
  recentOpenRouterCount: number;
  unbenchmarkedNewReleases: number;
}

export interface MonitorDataset {
  generatedAt: string;
  sourceUrls: {
    epochAi: string;
    epochPortal: string;
    openRouter: string;
    modelsDev: string;
    ekiMoodupuu?: string;
    ekiDataCsv?: string;
  };
  counts: DatasetCounts;
  latestReleaseDate: string | null;
  benchmarks: BenchmarkDef[];
  models: ModelRecord[];
  recentOpenRouterModels: OpenRouterRecentModel[];
}

export interface LiveSyncState {
  status: 'idle' | 'syncing' | 'live' | 'snapshot' | 'offline';
  lastSyncAt: string | null;
  liveModelsSeen: number;
  pricesUpdated: number;
  newModelsDiscovered: number;
  message: string;
}

export interface StoryMetrics {
  frontierLeader: ModelRecord | null;
  topOpenValue: ModelRecord | null;
  bestOpenOverall: ModelRecord | null;
  openShareOfFrontierPct: number;
  costSavingsMultiplier: number;
  costSavingsPct: number;
  paretoCount: number;
  newLast30Days: number;
  headline: string;
  subheadline: string;
}

export interface OpenRouterApiModel {
  id: string;
  canonical_slug?: string;
  name?: string;
  created?: number;
  context_length?: number;
  is_open_weight?: boolean;
  architecture?: {
    output_modalities?: string[];
  };
  pricing?: {
    prompt?: string | number;
    completion?: string | number;
  };
}
