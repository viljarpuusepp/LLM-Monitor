import type {
  BlocSummary,
  ModelRecord,
  MonitorDataset,
  OpenRouterApiModel,
  OpenRouterRecentModel,
  PriceMetric,
  RegionBloc,
  StoryMetrics,
  TimelinePoint,
} from '../types/llm';
import type { Lang } from '../i18n/lang';

const EXCLUDED_SUFFIXES = [
  ':free',
  ':batch',
  ':tee',
  ':nitro',
  ':floor',
  ':extended',
  ':online',
  ':exacto',
];

const NON_CHAT_HINTS = [
  'lyria',
  'imagen',
  'veo',
  'sora',
  'whisper',
  'tts',
  'embed',
  'rerank',
  'moderation',
  'music',
  'stable-diffusion',
  'flux-',
  'dall-e',
];

const VARIANT_TOKENS = new Set([
  'preview',
  'latest',
  'open',
  'instruct',
  'chat',
  'exp',
  'experimental',
  'beta',
  'alpha',
  'it',
  'base',
  'thinking',
  'reasoning',
]);

export function normName(value: string): string {
  return (value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function candidateKeys(raw: string): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  const add = (v: string) => {
    const n = normName(v);
    if (n.length >= 2 && !seen.has(n)) {
      seen.add(n);
      keys.push(n);
    }
  };
  if (!raw) return keys;
  let s = raw.trim();
  if (s.includes('/')) s = s.slice(s.indexOf('/') + 1);
  if (s.includes(':')) {
    const idx = s.indexOf(':');
    if (idx < 32) add(s.slice(idx + 1));
  }
  add(s);
  const noParen = s.replace(/\([^)]*\)/g, ' ');
  add(noParen);
  const noDate = noParen.replace(/[\s_-]+(20\d{2}[\s_-]?\d{2}[\s_-]?\d{2}|\d{4})$/, '');
  add(noDate);
  const baseTokens = normName(noDate)
    .split(' ')
    .filter((t) => t && !VARIANT_TOKENS.has(t));
  if (baseTokens.length > 0) add(baseTokens.join(' '));
  return keys;
}

export function getModelPrice(model: ModelRecord, metric: PriceMetric): number | null {
  if (metric === 'input') return model.inputPricePer1M;
  if (metric === 'output') return model.outputPricePer1M;
  return model.blendedPricePer1M;
}

export function computeParetoFrontier(
  models: ModelRecord[],
  metric: PriceMetric = 'blended'
): ModelRecord[] {
  const priced = models.filter((m) => {
    const p = getModelPrice(m, metric);
    return p !== null && p > 0.005 && Number.isFinite(m.eci);
  });
  priced.sort((a, b) => {
    const pa = getModelPrice(a, metric) ?? Infinity;
    const pb = getModelPrice(b, metric) ?? Infinity;
    if (pa !== pb) return pa - pb;
    return b.eci - a.eci;
  });

  const frontier: ModelRecord[] = [];
  let maxEci = -Infinity;
  for (const m of priced) {
    if (m.eci > maxEci) {
      frontier.push(m);
      maxEci = m.eci;
    }
  }
  return frontier;
}

// Single shared selector for the featured open-weight challenger across summary, headline, chart & rail (F4)
export function selectTopOpenValueModel(
  frontier: ModelRecord[],
  allPriced: ModelRecord[],
  getY: (m: ModelRecord) => number | null,
  priceMetric: PriceMetric = 'blended',
  maxPrice = 1.5
): ModelRecord | null {
  const byYDesc = (a: ModelRecord, b: ModelRecord) => (getY(b) ?? 0) - (getY(a) ?? 0);
  const frontierOpenUnderCap = frontier
    .filter((m) => m.weightType === 'open' && (getModelPrice(m, priceMetric) ?? Infinity) <= maxPrice)
    .sort(byYDesc);
  if (frontierOpenUnderCap.length > 0) return frontierOpenUnderCap[0];

  const frontierOpen = frontier.filter((m) => m.weightType === 'open').sort(byYDesc);
  if (frontierOpen.length > 0) return frontierOpen[0];

  const anyOpen = allPriced.filter((m) => m.weightType === 'open').sort(byYDesc);
  return anyOpen[0] ?? null;
}

export function computeStoryMetrics(
  allModels: ModelRecord[],
  recentReleases: OpenRouterRecentModel[],
  referenceDateIso: string | null
): StoryMetrics {
  const priced = allModels.filter(
    (m) => m.blendedPricePer1M !== null && m.blendedPricePer1M > 0.005
  );
  const frontier = computeParetoFrontier(priced, 'blended');

  const frontierLeader =
    frontier.length > 0
      ? frontier[frontier.length - 1]
      : allModels.length > 0
        ? allModels[0]
        : null;

  const openPriced = priced
    .filter((m) => m.weightType === 'open')
    .sort((a, b) => b.eci - a.eci);
  const bestOpenOverall = openPriced[0] ?? null;

  const topOpenValue =
    selectTopOpenValueModel(frontier, priced, (m) => m.eci, 'blended', 1.5) ?? bestOpenOverall;

  const openShareOfFrontierPct =
    frontierLeader && topOpenValue && frontierLeader.eci > 0
      ? (topOpenValue.eci / frontierLeader.eci) * 100
      : 0;

  const leaderPrice = frontierLeader?.blendedPricePer1M ?? 0;
  const openPrice = topOpenValue?.blendedPricePer1M ?? 0;
  const costSavingsMultiplier =
    leaderPrice > 0 && openPrice > 0 ? leaderPrice / openPrice : 0;
  const costSavingsPct =
    leaderPrice > 0 && openPrice > 0
      ? ((leaderPrice - openPrice) / leaderPrice) * 100
      : 0;

  // Count models released within 30 days of latest date or reference timestamp
  const refMs = referenceDateIso
    ? new Date(referenceDateIso.includes('T') ? referenceDateIso : `${referenceDateIso}T00:00:00Z`).getTime()
    : Date.now();
  const windowStart = refMs - 30 * 24 * 60 * 60 * 1000;
  const newBench = allModels.filter((m) => {
    if (!m.releaseDate) return false;
    const t = new Date(`${m.releaseDate}T00:00:00Z`).getTime();
    return t >= windowStart && t <= refMs + 86400000;
  }).length;
  const newUnbench = recentReleases.filter((r) => {
    if (r.matchedEciModel || !r.releaseDate) return false;
    const t = new Date(`${r.releaseDate}T00:00:00Z`).getTime();
    return t >= windowStart;
  }).length;

  const headline =
    frontierLeader && topOpenValue && costSavingsMultiplier >= 2
      ? `Open-weight models deliver ${openShareOfFrontierPct.toFixed(0)}% of frontier intelligence at ${costSavingsMultiplier >= 10 ? `${Math.round(costSavingsMultiplier)}×` : `${costSavingsMultiplier.toFixed(1)}×`} lower cost`
      : 'Capability scales logarithmically with API inference cost across LLM releases';

  const subheadline =
    frontierLeader && topOpenValue
      ? `${topOpenValue.name} reaches ECI ${topOpenValue.eci.toFixed(1)} at $${(topOpenValue.blendedPricePer1M ?? 0).toFixed(2)}/1M blended tokens, versus ${frontierLeader.name} at ECI ${frontierLeader.eci.toFixed(1)} ($${(frontierLeader.blendedPricePer1M ?? 0).toFixed(2)}/1M).`
      : 'Compare Epoch Capabilities Index (ECI) against blended 3:1 API token pricing (USD per 1M tokens).';

  return {
    frontierLeader,
    topOpenValue,
    bestOpenOverall,
    openShareOfFrontierPct,
    costSavingsMultiplier,
    costSavingsPct,
    paretoCount: frontier.length,
    newLast30Days: newBench + newUnbench,
    headline,
    subheadline,
  };
}

export interface LabelCandidate {
  id: string;
  anchorX: number;
  anchorY: number;
  labelY: number;
  text: string;
  subtext: string;
  side: 'left' | 'right';
  color: string;
  preferredY?: number;
}

export function resolveLabelCollisions(
  items: LabelCandidate[],
  minGapPx: number,
  minY: number,
  maxY: number,
  avoidPoints: Array<{ x: number; y: number }> = []
): LabelCandidate[] {
  const bySide = (side: 'left' | 'right') => {
    const group = items
      .filter((i) => i.side === side)
      .sort((a, b) => a.labelY - b.labelY)
      .map((i) => ({ ...i }));

    // Nudge each label vertically away from nearby scatter points (F3)
    for (const item of group) {
      const approxWidth = Math.max(item.text.length * 7.8, item.subtext.length * 7.2) + 12;
      const boxLeft = side === 'left' ? item.anchorX - 18 - approxWidth : item.anchorX + 18;
      const boxRight = side === 'left' ? item.anchorX - 18 : item.anchorX + 18 + approxWidth;
      const hitsPoint = (cy: number) =>
        avoidPoints.some(
          (pt) =>
            Math.hypot(pt.x - item.anchorX, pt.y - item.anchorY) > 6 &&
            pt.x >= boxLeft - 6 &&
            pt.x <= boxRight + 6 &&
            pt.y >= cy - 16 &&
            pt.y <= cy + 20
        );
      if (hitsPoint(item.labelY)) {
        const shifts = [-22, -34, 22, -46, 36];
        for (const dy of shifts) {
          const candY = Math.max(minY, Math.min(maxY, item.labelY + dy));
          if (!hitsPoint(candY)) {
            item.labelY = candY;
            break;
          }
        }
      }
    }

    group.sort((a, b) => a.labelY - b.labelY);
    for (let i = 1; i < group.length; i += 1) {
      if (group[i].labelY - group[i - 1].labelY < minGapPx) {
        group[i].labelY = group[i - 1].labelY + minGapPx;
      }
    }
    if (group.length > 0 && group[group.length - 1].labelY > maxY) {
      group[group.length - 1].labelY = maxY;
      for (let i = group.length - 2; i >= 0; i -= 1) {
        if (group[i + 1].labelY - group[i].labelY < minGapPx) {
          group[i].labelY = group[i + 1].labelY - minGapPx;
        }
      }
    }
    if (group.length > 0 && group[0].labelY < minY) {
      group[0].labelY = minY;
      for (let i = 1; i < group.length; i += 1) {
        if (group[i].labelY - group[i - 1].labelY < minGapPx) {
          group[i].labelY = group[i - 1].labelY + minGapPx;
        }
      }
    }
    return group;
  };

  return [...bySide('left'), ...bySide('right')];
}

export interface LiveMergeResult {
  dataset: MonitorDataset;
  liveModelsSeen: number;
  pricesUpdated: number;
  newModelsDiscovered: number;
}

export function mergeLiveOpenRouter(
  base: MonitorDataset,
  apiModels: OpenRouterApiModel[]
): LiveMergeResult {
  const byId = new Map<string, OpenRouterApiModel>();
  const byKey = new Map<string, OpenRouterApiModel>();
  const freeKeys = new Set<string>();

  const isChat = (m: OpenRouterApiModel): boolean => {
    const out = m.architecture?.output_modalities;
    if (out && out.length > 0 && !out.some((o) => o.toLowerCase() === 'text')) {
      return false;
    }
    const hay = `${m.id} ${m.name ?? ''}`.toLowerCase();
    return !NON_CHAT_HINTS.some((h) => hay.includes(h));
  };

  for (const m of apiModels) {
    if (!m.id || m.id.startsWith('~')) continue;
    if (m.id.endsWith(':free')) {
      for (const k of candidateKeys(m.name ?? m.id)) freeKeys.add(k);
      continue;
    }
    if (EXCLUDED_SUFFIXES.some((s) => m.id.endsWith(s))) continue;
    byId.set(m.id, m);
    for (const raw of [m.name ?? '', m.id]) {
      for (const k of candidateKeys(raw)) {
        if (!byKey.has(k)) byKey.set(k, m);
      }
    }
  }

  let pricesUpdated = 0;
  const matchedModelByOrId = new Map<string, string>();
  const matchedModelByKey = new Map<string, string | null>();
  const registerUniqueKey = (k: string, modelId: string) => {
    if (!matchedModelByKey.has(k)) {
      matchedModelByKey.set(k, modelId);
    } else if (matchedModelByKey.get(k) !== modelId) {
      matchedModelByKey.set(k, null); // ambiguous key shared by multiple models
    }
  };

  const updatedModels: ModelRecord[] = base.models.map((model) => {
    for (const k of [...candidateKeys(model.name), ...candidateKeys(model.epochModel)]) {
      registerUniqueKey(k, model.id);
    }
    let hit = model.openRouterId ? byId.get(model.openRouterId) : undefined;
    if (!hit) {
      for (const k of [...candidateKeys(model.name), ...candidateKeys(model.epochModel)]) {
        const candidate = byKey.get(k);
        if (candidate) {
          hit = candidate;
          break;
        }
      }
    }
    if (!hit) return model;
    matchedModelByOrId.set(hit.id, model.id);

    const pInRaw = Number(hit.pricing?.prompt);
    const pOutRaw = Number(hit.pricing?.completion);
    if (
      !Number.isFinite(pInRaw) ||
      !Number.isFinite(pOutRaw) ||
      pInRaw < 0 ||
      pOutRaw < 0
    ) {
      return model;
    }
    const inPm = Math.round(pInRaw * 1e6 * 10000) / 10000;
    const outPm = Math.round(pOutRaw * 1e6 * 10000) / 10000;
    const blended = Math.round(((3 * inPm + outPm) / 4) * 10000) / 10000;
    if (blended <= 0 || inPm > 500 || outPm > 1500) return model;

    const changed =
      model.blendedPricePer1M === null ||
      Math.abs(model.blendedPricePer1M - blended) > 0.005;
    if (changed) pricesUpdated += 1;

    return {
      ...model,
      openRouterId: hit.id,
      inputPricePer1M: inPm,
      outputPricePer1M: outPm,
      blendedPricePer1M: blended,
      priceSource: changed ? 'openrouter-live' : model.priceSource ?? 'openrouter',
      contextLength: hit.context_length ?? model.contextLength,
      livePriceUpdated: changed,
    };
  });

  // Auto-discover newly released OpenRouter chat models
  const existingRecentIds = new Set(base.recentOpenRouterModels.map((r) => r.id));
  const seenBases = new Set<string>();
  const recent: OpenRouterRecentModel[] = [];
  let newModelsDiscovered = 0;

  const sortedApi = [...apiModels]
    .filter(
      (m) =>
        m.id &&
        !m.id.startsWith('~') &&
        !EXCLUDED_SUFFIXES.some((s) => m.id.endsWith(s)) &&
        isChat(m)
    )
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0));

  for (const m of sortedApi) {
    const rawName = m.name ?? m.id;
    const colon = rawName.indexOf(':');
    const display = colon >= 0 ? rawName.slice(colon + 1).trim() : rawName;
    const provider = colon >= 0 ? rawName.slice(0, colon).trim() : m.id.split('/')[0];
    const baseKey = normName(display);
    if (!baseKey || seenBases.has(baseKey)) continue;
    seenBases.add(baseKey);

    const pIn = Number(m.pricing?.prompt);
    const pOut = Number(m.pricing?.completion);
    const inPm =
      Number.isFinite(pIn) && pIn >= 0 && pIn * 1e6 <= 500
        ? Math.round(pIn * 1e6 * 10000) / 10000
        : null;
    const outPm =
      Number.isFinite(pOut) && pOut >= 0 && pOut * 1e6 <= 1500
        ? Math.round(pOut * 1e6 * 10000) / 10000
        : null;
    const blended =
      inPm !== null && outPm !== null
        ? Math.round(((3 * inPm + outPm) / 4) * 10000) / 10000
        : null;

    const releaseDate = m.created
      ? new Date(m.created * 1000).toISOString().slice(0, 10)
      : null;

    let matchedModelId: string | null = matchedModelByOrId.get(m.id) ?? null;
    if (!matchedModelId) {
      const exactDisplayKey = normName(display);
      const exactHit = matchedModelByKey.get(exactDisplayKey);
      if (exactHit) {
        matchedModelId = exactHit;
      } else {
        for (const k of candidateKeys(display)) {
          const hitId = matchedModelByKey.get(k);
          if (hitId) {
            matchedModelId = hitId;
            break;
          }
        }
      }
    }
    const isMatched = matchedModelId !== null;
    const discoveredLive = !existingRecentIds.has(m.id);
    if (discoveredLive) newModelsDiscovered += 1;

    recent.push({
      id: m.id,
      name: display,
      provider,
      created: m.created ?? null,
      releaseDate,
      weightType: m.is_open_weight ? 'open' : 'closed',
      inputPricePer1M: inPm,
      outputPricePer1M: outPm,
      blendedPricePer1M: blended,
      contextLength: m.context_length ?? null,
      hasFreeTier: candidateKeys(display).some((k) => freeKeys.has(k)),
      matchedEciModel: isMatched,
      matchedModelId,
      discoveredLive,
    });
    if (recent.length >= 30) break;
  }

  return {
    dataset: {
      ...base,
      counts: {
        ...base.counts,
        pricedBenchmarked: updatedModels.filter((m) => m.blendedPricePer1M !== null).length,
        openRouterCatalogTotal: apiModels.length,
        recentOpenRouterCount: recent.length,
        unbenchmarkedNewReleases: recent.filter((r) => !r.matchedModelId).length,
      },
      models: updatedModels,
      recentOpenRouterModels: recent,
    },
    liveModelsSeen: apiModels.length,
    pricesUpdated,
    newModelsDiscovered,
  };
}

// Single source of truth for matching OpenRouter recent releases to audited ECI models (F6)
export function resolveRecentMatchedModelId(
  r: OpenRouterRecentModel,
  models: ModelRecord[]
): string | null {
  if (r.matchedModelId && models.some((m) => m.id === r.matchedModelId)) {
    return r.matchedModelId;
  }
  const byOrId = models.find((m) => m.openRouterId && m.openRouterId === r.id);
  if (byOrId) return byOrId.id;
  const byId = models.find((m) => m.id === r.id);
  if (byId) return byId.id;

  const rNorm = normName(r.name);
  const byExact = models.find((m) => normName(m.name) === rNorm);
  if (byExact) return byExact.id;

  const rKeys = candidateKeys(r.name);
  if (rKeys.length === 0) return null;
  const matches = new Set<string>();
  for (const m of models) {
    const mKeys = new Set([...candidateKeys(m.name), ...candidateKeys(m.epochModel)]);
    if (rKeys.some((k) => mKeys.has(k))) {
      matches.add(m.id);
      if (matches.size > 1) return null;
    }
  }
  return matches.size === 1 ? [...matches][0] : null;
}

export function countUnbenchmarkedRecent(
  recent: OpenRouterRecentModel[],
  models: ModelRecord[]
): number {
  return recent.filter((r) => resolveRecentMatchedModelId(r, models) === null).length;
}

// ==========================================================================
// Geopolitical / Superpower Balance Analytics
// ==========================================================================

const EU_EUROPE_MARKERS = [
  'france',
  'united kingdom',
  'germany',
  'netherlands',
  'sweden',
  'finland',
  'estonia',
  'spain',
  'italy',
  'poland',
  'switzerland',
  'denmark',
  'norway',
  'austria',
  'belgium',
  'ireland',
];

export const BLOC_COLORS: Record<Exclude<RegionBloc, 'Unattributed'>, string> = {
  USA: '#0057b8',
  China: '#d9381e',
  'EU / Europe': '#b88a00',
  'UAE & RoW': '#555c65',
  India: '#8f969e',
  Russia: '#8f969e',
};

export const BLOC_TEXT_COLORS: Record<Exclude<RegionBloc, 'Unattributed'>, string> = {
  USA: '#003e85',
  China: '#a32410',
  'EU / Europe': '#6e5200',
  'UAE & RoW': '#3d4248',
  India: '#3d4248',
  Russia: '#3d4248',
};

export const BLOC_SHORT_CODES: Record<RegionBloc, string> = {
  USA: 'USA',
  China: 'CN',
  'EU / Europe': 'EU',
  'UAE & RoW': 'UAE',
  India: 'IN',
  Russia: 'RU',
  Unattributed: '—',
};

export function getBlocShortCode(bloc: RegionBloc, lang: Lang = 'en'): string {
  if (lang === 'et') {
    if (bloc === 'EU / Europe') return 'EL';
    if (bloc === 'UAE & RoW') return 'AÜE';
  }
  return BLOC_SHORT_CODES[bloc];
}

export function isJointCountry(model: ModelRecord): boolean {
  return (model.country || '').includes(',');
}

export function getRegionBloc(model: ModelRecord): RegionBloc {
  const c = (model.country || '').trim();
  const lower = c.toLowerCase();
  if (!lower || lower === 'unknown') return 'Unattributed';
  if (EU_EUROPE_MARKERS.some((marker) => lower.includes(marker))) return 'EU / Europe';
  if (lower.includes('united states')) return 'USA';
  if (lower.includes('china')) return 'China';
  if (lower.includes('india')) return 'India';
  if (lower.includes('russia')) return 'Russia';
  return 'UAE & RoW';
}

function medianOf(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function computeSuperpowerSummaries(
  models: ModelRecord[],
  lang: Lang = 'en'
): {
  attributedTotal: number;
  unattributedCount: number;
  usChinaSharePct: number;
  indiaCount: number;
  russiaCount: number;
  blocs: BlocSummary[];
} {
  const buckets = new Map<Exclude<RegionBloc, 'Unattributed'>, ModelRecord[]>();
  const orderedBlocs: Array<Exclude<RegionBloc, 'Unattributed'>> = [
    'USA',
    'China',
    'EU / Europe',
    'UAE & RoW',
    'India',
    'Russia',
  ];
  for (const b of orderedBlocs) buckets.set(b, []);

  let unattributedCount = 0;
  for (const m of models) {
    const b = getRegionBloc(m);
    if (b === 'Unattributed') {
      unattributedCount += 1;
    } else {
      buckets.get(b)?.push(m);
    }
  }

  const attributedTotal = models.length - unattributedCount;
  const usChinaCount = (buckets.get('USA')?.length ?? 0) + (buckets.get('China')?.length ?? 0);
  const usChinaSharePct = attributedTotal > 0 ? (usChinaCount / attributedTotal) * 100 : 0;
  const indiaCount = buckets.get('India')?.length ?? 0;
  const russiaCount = buckets.get('Russia')?.length ?? 0;

  const blocs: BlocSummary[] = orderedBlocs.map((bloc) => {
    const list = buckets.get(bloc) ?? [];
    const count = list.length;
    const openCount = list.filter((m) => m.weightType === 'open').length;
    const closedCount = count - openCount;
    const topModel =
      count > 0 ? [...list].sort((a, b) => b.eci - a.eci)[0] : null;
    const prices = list
      .map((m) => m.blendedPricePer1M)
      .filter((p): p is number => p !== null && p > 0);
    const orgFreq = new Map<string, number>();
    for (const m of list) {
      const org = m.organization || 'Unknown';
      orgFreq.set(org, (orgFreq.get(org) ?? 0) + 1);
    }
    const topOrgs = [...orgFreq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name]) => name);

    let note = '';
    if (lang === 'et') {
      if (bloc === 'USA') {
        note = 'Suletud kaaludega tippliider; seab globaalse ECI lae kõrgema API hinna juures.';
      } else if (bloc === 'China') {
        note = 'Avatud kaaludega hinnavõistleja; vähendab kiiresti ECI vahet murdosa tokenihinnaga.';
      } else if (bloc === 'EU / Europe') {
        note =
          'Tugineb peaaegu täielikult Prantsusmaa Mistral AI-le (sh Prantsusmaa–USA Nvidia ühismudel). Saksamaal on 0 ECI mudelit.';
      } else if (bloc === 'UAE & RoW') {
        note =
          count > 0 && topModel && (topModel.releaseDate ?? '') < '2025-01-01'
            ? 'Varajane 2023. aasta avatud kaaludega laine (TII Falcon); uuemaid ECI tippmudeleid pole lisandunud.'
            : 'Väljaspool USA-d, Hiinat ja EL-i loodud mudelid, mis mitmekesistavad avatud ja API turgu.';
      } else if (bloc === 'India') {
        note =
          count === 0
            ? 'Suur AI-talentide ja rakendusturg, kuid senini 0 auditeeritud mudelit Epoch AI ECI edetabelis.'
            : 'Hiljuti lisandunud auditeeritud globaalsetesse võimekustestidesse.';
      } else if (bloc === 'Russia') {
        note =
          count === 0
            ? 'Piiratud arvutusvõimsusega siseturg; 0 mudelit auditeeritud ECI-s või OpenRouteris.'
            : 'Hiljuti lisandunud auditeeritud globaalsetesse võimekustestidesse.';
      }
    } else {
      if (bloc === 'USA') {
        note = 'Closed-weight frontier leader; sets the global peak ECI while commanding premium API prices.';
      } else if (bloc === 'China') {
        note = 'Open-weight cost challenger; rapidly narrows the ECI gap at a fraction of US token pricing.';
      } else if (bloc === 'EU / Europe') {
        note =
          'Anchored almost entirely by France\u2019s Mistral AI (incl. joint Franco-US Nvidia release). Germany has 0 ECI models.';
      } else if (bloc === 'UAE & RoW') {
        note =
          count > 0 && topModel && (topModel.releaseDate ?? '') < '2025-01-01'
            ? 'Early 2023 open-weight push (TII Falcon); no newer frontier entrants in audited ECI since.'
            : 'Non-US/CN/EU frontier entrants contributing to global open and API diversity.';
      } else if (bloc === 'India') {
        note =
          count === 0
            ? 'Major AI talent & deployment market, yet 0 audited frontier models in Epoch AI ECI so far.'
            : 'Newly entered audited global frontier evaluations.';
      } else if (bloc === 'Russia') {
        note =
          count === 0
            ? 'Domestic-only ecosystem under compute restrictions; 0 models in audited global ECI or OpenRouter.'
            : 'Newly entered audited global frontier evaluations.';
      }
    }

    return {
      bloc,
      shortCode: BLOC_SHORT_CODES[bloc],
      color: BLOC_COLORS[bloc],
      count,
      sharePct: attributedTotal > 0 ? (count / attributedTotal) * 100 : 0,
      openCount,
      closedCount,
      openSharePct: count > 0 ? (openCount / count) * 100 : 0,
      topModel,
      medianPrice: medianOf(prices),
      topOrgs,
      hasJointModel: list.some((m) => isJointCountry(m)),
      note,
    };
  });

  return { attributedTotal, unattributedCount, usChinaSharePct, indiaCount, russiaCount, blocs };
}

function dateToHalfYear(iso: string | null): string | null {
  if (!iso || iso.length < 7) return null;
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  if (!Number.isFinite(year) || !Number.isFinite(month)) return null;
  if (year <= 2023) return '2023';
  return `${year}-H${month <= 6 ? 1 : 2}`;
}

export function computeFrontierRaceTimeline(models: ModelRecord[]): TimelinePoint[] {
  const periodSet = new Set<string>([
    '2023',
    '2024-H1',
    '2024-H2',
    '2025-H1',
    '2025-H2',
    '2026-H1',
    '2026-H2',
  ]);
  for (const m of models) {
    const p = dateToHalfYear(m.releaseDate);
    if (p && p >= '2023') periodSet.add(p);
  }
  const periods = [...periodSet].sort();

  const bestAt = (bloc: RegionBloc, uptoPeriod: string): ModelRecord | null => {
    let best: ModelRecord | null = null;
    for (const m of models) {
      if (getRegionBloc(m) !== bloc) continue;
      const p = dateToHalfYear(m.releaseDate);
      if (!p || p > uptoPeriod) continue;
      if (!best || m.eci > best.eci) best = m;
    }
    return best;
  };

  return periods.map((period) => {
    const usa = bestAt('USA', period);
    const china = bestAt('China', period);
    const eu = bestAt('EU / Europe', period);
    const uae = bestAt('UAE & RoW', period);
    return {
      period,
      usa: usa ? usa.eci : null,
      usaModel: usa ? usa.name : null,
      china: china ? china.eci : null,
      chinaModel: china ? china.name : null,
      eu: eu ? eu.eci : null,
      euModel: eu ? eu.name : null,
      uae: uae ? uae.eci : null,
      uaeModel: uae ? uae.name : null,
      usaMinusChina: usa && china ? Number((usa.eci - china.eci).toFixed(1)) : null,
      usaMinusEu: usa && eu ? Number((usa.eci - eu.eci).toFixed(1)) : null,
    };
  });
}
