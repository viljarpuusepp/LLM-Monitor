import type { ModelRecord } from '../../types/llm';

export type ProviderKey =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'xai'
  | 'meta'
  | 'mistral'
  | 'deepseek'
  | 'qwen'
  | 'kimi'
  | 'glm'
  | 'github'
  | 'perplexity';

export type FocusedProviderFilter = ProviderKey | 'all' | 'china';

export type EduAvailability =
  | 'individual-free'
  | 'individual-discount'
  | 'campus-only'
  | 'none';

export type PlanTierFilter = 'all' | 'free' | 'edu' | 'paid-20' | 'heavy-api' | 'china';

export type NeedKey =
  | 'coding'
  | 'research'
  | 'mathReasoning'
  | 'longContext'
  | 'estonian'
  | 'mediaGen'
  | 'limitEndurance'
  | 'eduPrivacy'
  | 'valueScore';

export type UseCaseId =
  | 'study-research'
  | 'coding-ide'
  | 'math-science'
  | 'everyday-writing'
  | 'long-pdfs'
  | 'estonian-lang'
  | 'video-media'
  | 'heavy-agents';

export type BudgetTier = 'free' | 'under10' | 'under20' | 'heavy';

export interface NeedColumn {
  key: NeedKey;
  label: string;
  shortDomain: string;
  description: string;
}

export interface SubscriptionPlan {
  id: string;
  provider: ProviderKey;
  providerLabel: string;
  name: string;
  tierGroup: 'free' | 'edu' | 'paid-20' | 'heavy-api';
  standardPriceUsd: number | null;
  priceDisplay: string;
  eduPriceUsd: number | null;
  eduPriceDisplay: string;
  eduAvailability: EduAvailability;
  eduShortTag: string;
  eduNote: string;
  dailyDriverModel: string;
  heavyModel: string;
  limitSummary: string;
  limitTip: string;
  bestFor: string;
  scores: Record<NeedKey, number>;
}

export interface UseCaseOption {
  id: UseCaseId;
  label: string;
  shortHint: string;
  weights: Partial<Record<NeedKey, number>>;
}

export interface ProviderTierPair {
  provider: ProviderKey;
  label: string;
  color: string;
  heavyModelName: string;
  midTierModelNames: string[];
  sweetSpotModelName: string;
  quotaContext: string;
}

export interface RecommendationResult {
  primaryPlan: SubscriptionPlan;
  secondaryPlan: SubscriptionPlan | null;
  secondaryReason: string | null;
  freeBackupPlan: SubscriptionPlan;
  tierPair: ProviderTierPair | null;
  burnMultiplier: number | null;
  eciRetentionPct: number | null;
  heavyModel: ModelRecord | null;
  sweetSpotModel: ModelRecord | null;
  selectedLabels: string[];
}

export const PROVIDER_META: Record<ProviderKey, { label: string; color: string }> = {
  openai: { label: 'OpenAI / ChatGPT', color: '#1d4e89' },
  anthropic: { label: 'Anthropic / Claude', color: '#c84b31' },
  google: { label: 'Google / Gemini', color: '#2e6b8a' },
  xai: { label: 'xAI / Grok', color: '#3d3a36' },
  meta: { label: 'Meta / Muse', color: '#5b6e58' },
  mistral: { label: 'Mistral / Vibe', color: '#b57c14' },
  deepseek: { label: 'DeepSeek / API', color: '#736d63' },
  qwen: { label: 'Alibaba / Qwen', color: '#9e5324' },
  kimi: { label: 'Moonshot / Kimi', color: '#275d63' },
  glm: { label: 'Z.ai / GLM', color: '#7a3e48' },
  github: { label: 'GitHub Copilot', color: '#161616' },
  perplexity: { label: 'Perplexity', color: '#4a6b53' },
};

export const CHINA_PROVIDERS: ReadonlySet<ProviderKey> = new Set([
  'deepseek',
  'qwen',
  'kimi',
  'glm',
]);

export function isChinaProvider(p: ProviderKey): boolean {
  return CHINA_PROVIDERS.has(p);
}

export const CHINA_SPOTLIGHT_MODELS: Array<{ name: string; org: string; color: string }> = [
  { name: 'Kimi K3.1 Pro', org: 'Moonshot', color: '#275d63' },
  { name: 'Tencent Hy4', org: 'Tencent', color: '#4a6b53' },
  { name: 'Qwen4-Max', org: 'Alibaba', color: '#9e5324' },
];

export const NEED_COLUMNS: NeedColumn[] = [
  {
    key: 'coding',
    label: 'Kodeerimine',
    shortDomain: 'IDE & kood',
    description: 'Sobivus tarkvaraarenduseks, silumiseks, IDE integratsiooniks ja pikkadeks koodifailideks.',
  },
  {
    key: 'research',
    label: 'Uurimistöö',
    shortDomain: 'Viited & veeb',
    description: 'Veebiotsing, allikate kontroll, süvaanalüüs ja akadeemilise teksti kokkuvõtmine.',
  },
  {
    key: 'mathReasoning',
    label: 'Matemaatika',
    shortDomain: 'Loogika & teadus',
    description: 'Mitmesammuline arutlusvõime, tõestused, STEM-ülesanded ja andmeanalüüs.',
  },
  {
    key: 'longContext',
    label: 'Kontekst',
    shortDomain: 'PDF & mahud',
    description: 'Pikkade õpikute, PDF-ide, logide ja mitme faili korraga töötlemise võime.',
  },
  {
    key: 'estonian',
    label: 'Eesti keel',
    shortDomain: 'EKI mõõdupuu',
    description: 'Sooritus Eesti Keele Instituudi mõõdupuus (mõõdupuu.eki.ee): keelenõu, oskussõnavara, kultuur, faktid.',
  },
  {
    key: 'mediaGen',
    label: 'Video & pilt',
    shortDomain: 'Loovmeedia',
    description: 'Video- ja pildiloome (nt Muse Video 2, Muse Image 2, Veo/Imagen). Teksti-ECI seda eraldi ei mõõda.',
  },
  {
    key: 'limitEndurance',
    label: 'Limiidivaru',
    shortDomain: 'Ei lõppe kiiresti',
    description: 'Kui hästi pakett talub intensiivset igapäevast kasutust ilma 5h või päevalimiiti löömata.',
  },
  {
    key: 'eduPrivacy',
    label: 'EDU / Privaatsus',
    shortDomain: 'Tudengisoodus',
    description: 'Kas pakett pakub tasuta/soodus EDU-ligipääsu ja treenimisvaba privaatsust.',
  },
  {
    key: 'valueScore',
    label: 'Hinna–väärtus',
    shortDomain: 'Euro vs kasu',
    description: 'Üldine kasu euro kohta arvestades nii kvaliteeti, mahtu kui ka soodustusi.',
  },
];

export const USE_CASE_OPTIONS: UseCaseOption[] = [
  {
    id: 'study-research',
    label: 'Õppimine & uurimistöö',
    shortHint: 'Allikad, viited, eksamimaterjalid',
    weights: { research: 3, longContext: 2, eduPrivacy: 2, valueScore: 1.5, limitEndurance: 1 },
  },
  {
    id: 'coding-ide',
    label: 'Programmeerimine & IDE',
    shortHint: 'Projektid, veaparandus, Git',
    weights: { coding: 3.5, limitEndurance: 2, valueScore: 1.5, mathReasoning: 1 },
  },
  {
    id: 'math-science',
    label: 'Matemaatika & teadus',
    shortHint: 'Tõestused, STEM, rasked ülesanded',
    weights: { mathReasoning: 3.5, research: 1.5, coding: 1, limitEndurance: 1 },
  },
  {
    id: 'everyday-writing',
    label: 'Igapäevane tekst & töö',
    shortHint: 'Kirjad, kokkuvõtted, tõlkimine',
    weights: { valueScore: 2.5, limitEndurance: 2.5, research: 1.5, eduPrivacy: 1 },
  },
  {
    id: 'long-pdfs',
    label: 'Pikad PDF-id & mahud',
    shortHint: 'Õpikud, lepingud, terved repositooriumid',
    weights: { longContext: 3.5, research: 2, limitEndurance: 1.5, valueScore: 1 },
  },
  {
    id: 'estonian-lang',
    label: 'Eesti keel & kohalik info',
    shortHint: 'EKI mõõdupuu (keelenõu, faktid)',
    weights: { estonian: 4, research: 1.5, eduPrivacy: 1, valueScore: 1 },
  },
  {
    id: 'video-media',
    label: 'Video, pilt & loovmeedia',
    shortHint: 'Muse Video 2, klipid, pildid',
    weights: { mediaGen: 4, valueScore: 1.5, limitEndurance: 1 },
  },
  {
    id: 'heavy-agents',
    label: 'Agendid & raske maht',
    shortHint: 'Pidevad töövood ilma ooteajata',
    weights: { limitEndurance: 3.5, coding: 2, mathReasoning: 2, valueScore: 1 },
  },
];

export const PROVIDER_TIER_PAIRS: ProviderTierPair[] = [
  {
    provider: 'openai',
    label: 'OpenAI / ChatGPT',
    color: '#1d4e89',
    heavyModelName: 'GPT-6.3 Astra',
    midTierModelNames: ['GPT-6.2 Astra', 'GPT-6.2 Sol'],
    sweetSpotModelName: 'GPT-6.1 Terra',
    quotaContext:
      'GPT-6.2 Sol ($4/1M, ECI 168.5) ja GPT-6.1 Terra ($2/1M, ECI 167.1) annavad 4×–8× väiksema limiidikulu kui GPT-6.3 / 6.2 Astra ($16/1M).',
  },
  {
    provider: 'anthropic',
    label: 'Anthropic / Claude',
    color: '#c84b31',
    heavyModelName: 'Claude Fable 5.2',
    midTierModelNames: ['Claude Opus 5.5'],
    sweetSpotModelName: 'Claude Sonnet 5.5',
    quotaContext:
      'Claude 5-tunni ja nädalalimiit kulub Sonnet 5.5 peal ~4× aeglasemalt kui Fable 5.2 peal (Opus 5.5 on 2× säästlikum vaheaste).',
  },
  {
    provider: 'google',
    label: 'Google / Gemini',
    color: '#2e6b8a',
    heavyModelName: 'Gemini 4 Carbon',
    midTierModelNames: ['Gemini 4 Neon', 'Gemini 3.8 Flash'],
    sweetSpotModelName: 'Gemini 4 Hydrogen',
    quotaContext:
      '1M kontekst säilib; Hydrogen (ja odavam 3.8 Flash) hoiavad Pro/Plus limiiti 2.7×–4.8× kauem kui Carbon.',
  },
  {
    provider: 'xai',
    label: 'xAI / Grok',
    color: '#3d3a36',
    heavyModelName: 'Grok 4.6',
    midTierModelNames: ['Grok 4.20'],
    sweetSpotModelName: 'Grok 4 Fast',
    quotaContext:
      'Grok 4 Fast ($0.275/1M) säästab X Subscription nädalakvooti ~11× kiiremini kui Grok 4.6 ($3.00/1M), sobides igapäevaseks tööks.',
  },
  {
    provider: 'meta',
    label: 'Meta / Muse (tekst)',
    color: '#5b6e58',
    heavyModelName: 'Muse Wonder',
    midTierModelNames: [],
    sweetSpotModelName: 'Muse Ember 1.1',
    quotaContext:
      'Meta tekstirivis on Muse Ember 1.1 (~57× odavam kui Muse Wonder). Videoloome mudel Muse Video 2 on eraldi $0.08/sek.',
  },
  {
    provider: 'mistral',
    label: 'Mistral / Vibe',
    color: '#b57c14',
    heavyModelName: 'Mistral Large 4',
    midTierModelNames: [],
    sweetSpotModelName: 'Mistral 5 Flash Preview',
    quotaContext: 'Mistral 5 Flash on nii odavam kui ka kõrgema ECI-ga kui Large 4.',
  },
  {
    provider: 'glm',
    label: 'Z.ai / GLM',
    color: '#7a3e48',
    heavyModelName: 'GLM-5.4',
    midTierModelNames: ['GLM-5.3'],
    sweetSpotModelName: 'GLM-5.3-Flash',
    quotaContext:
      'GLM-5.3 (ECI 157.1, $0.40) on 5.3× odavam kui GLM-5.4 (157.2, $2.15); GLM-5.3-Flash ($0.08) on 27.7× odavam.',
  },
  {
    provider: 'deepseek',
    label: 'DeepSeek / API',
    color: '#736d63',
    heavyModelName: 'DeepSeek V4 Pro 0813',
    midTierModelNames: [],
    sweetSpotModelName: 'DeepSeek V4.1 Flash 1017',
    quotaContext: 'API-s $20 eelarvega saad ~114M segatokenit ilma 5-tunni lukustuseta.',
  },
];

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'gemini-edu-eu',
    provider: 'google',
    providerLabel: 'Google / Gemini',
    name: 'Gemini AI Plus (EDU EU / rahv.)',
    tierGroup: 'edu',
    standardPriceUsd: 5,
    priceDisplay: '~$5/kuu',
    eduPriceUsd: 0,
    eduPriceDisplay: '$0 / 12 kuud',
    eduAvailability: 'individual-free',
    eduShortTag: 'EDU tasuta 12k',
    eduNote:
      'Rahvusvaheline ja EL (sh Eesti) pakkumine SheerID kinnitusega kuni 31.12.2026: 2× limiit, Study Notebooks, 400 GB pilve. USA tudengid saavad AI Pro (4× limiit, 5 TB, Workspace). Vaja pangakaarti — tühista enne 12 kuu lõppu!',
    dailyDriverModel: 'Gemini 4 Hydrogen',
    heavyModel: 'Gemini 4 Carbon',
    limitSummary: '2× kõrgemad limiidid kui tavatasuta (USA AI Pro: 4×).',
    limitTip: 'Kasuta suurte PDF-ide ja õpimärkmike jaoks Study Notebooks + Hydrogen/Flash mudelit.',
    bestFor: 'Parim $0 tudengipakett EL-is õppimiseks, pikkadeks materjalideks ja pilvemahuks.',
    scores: {
      coding: 2,
      research: 4,
      mathReasoning: 3,
      longContext: 4,
      estonian: 4,
      mediaGen: 3,
      limitEndurance: 3,
      eduPrivacy: 4,
      valueScore: 4,
    },
  },
  {
    id: 'github-copilot-edu',
    provider: 'github',
    providerLabel: 'GitHub Copilot',
    name: 'Copilot Student Pack',
    tierGroup: 'edu',
    standardPriceUsd: 10,
    priceDisplay: '$10/kuu',
    eduPriceUsd: 0,
    eduPriceDisplay: '$0 (tudengile)',
    eduAvailability: 'individual-free',
    eduShortTag: 'EDU tasuta',
    eduNote:
      'GitHub Education / Student Developer Pack kinnitatud tudengitele: piiramatu kooditäiendus IDE-s + GitHub AI Credits. Vestlus/agent kasutab auto-mudelivalikut.',
    dailyDriverModel: 'Auto-valik (IDE)',
    heavyModel: 'AI Credits piires',
    limitSummary: 'Piiramatu kooditäiendus; piiratud AI Credits vestlusele/agentidele.',
    limitTip: 'Hoia koodi autocomplete Copilotis tasuta ja tee raske arhitektuuriarutelu eraldi mudelis.',
    bestFor: 'Kohustuslik $0 baastööriist igale tarkvaraarendust õppivale tudengile.',
    scores: {
      coding: 4,
      research: 1,
      mathReasoning: 2,
      longContext: 3,
      estonian: 2,
      mediaGen: 1,
      limitEndurance: 4,
      eduPrivacy: 4,
      valueScore: 4,
    },
  },
  {
    id: 'meta-muse-free',
    provider: 'meta',
    providerLabel: 'Meta / Muse',
    name: 'Meta Muse Free',
    tierGroup: 'free',
    standardPriceUsd: 0,
    priceDisplay: '$0',
    eduPriceUsd: 0,
    eduPriceDisplay: '$0',
    eduAvailability: 'none',
    eduShortTag: 'Kõigile tasuta',
    eduNote:
      'Eraldi EDU-paketti pole; Muse äpis (ja Meta AI kanalites Instagram/WhatsApp/Messenger) on jooksev tasuta limiit ka Muse Video 2 ja Muse Image 2 jaoks (täpset sekundilimiiti ei avaldata).',
    dailyDriverModel: 'Muse Ember 1.1',
    heavyModel: 'Muse Video 2 / Wonder',
    limitSummary: 'Tasuta uuenev limiit Muse Video 2 klippidele (kuni 30s 720p) ja piltidele.',
    limitTip: 'Kasuta tasuta limiiti katsetamiseks ja lühikesteks klippideks; API maksab $0.08/sek.',
    bestFor: 'Parim $0 valik just video- ja pildiloomeks (Muse Video 2 & Image 2).',
    scores: {
      coding: 2,
      research: 2,
      mathReasoning: 2,
      longContext: 3,
      estonian: 3,
      mediaGen: 4,
      limitEndurance: 2,
      eduPrivacy: 1,
      valueScore: 4,
    },
  },
  {
    id: 'chatgpt-free',
    provider: 'openai',
    providerLabel: 'OpenAI / ChatGPT',
    name: 'ChatGPT Free',
    tierGroup: 'free',
    standardPriceUsd: 0,
    priceDisplay: '$0',
    eduPriceUsd: 0,
    eduPriceDisplay: '$0',
    eduAvailability: 'none',
    eduShortTag: 'Püsivat soodust pole',
    eduNote:
      'Individuaalset püsivat tudengisoodustust ei ole (USA 4-kuuline kampaania lõppes 31.10.2026). Ülikooli tasuta ligipääs on vaid ChatGPT Edu asutuselepingu kaudu.',
    dailyDriverModel: 'GPT-6.1 Terra',
    heavyModel: 'GPT-6.3 Astra',
    limitSummary: 'Rangelt piiratud sõnumid mõnetunnistes akendes, tipptundidel aeglustus.',
    limitTip: 'Ühenda mitu väikest küsimust üheks täpseks päringuks, et mitte kulutada akna sõnumilimiiti.',
    bestFor: 'Igapäevane kerge abi, Study Mode ja kiire veebiotsing ilma rahata.',
    scores: {
      coding: 2,
      research: 3,
      mathReasoning: 2,
      longContext: 2,
      estonian: 3,
      mediaGen: 2,
      limitEndurance: 1,
      eduPrivacy: 2,
      valueScore: 3,
    },
  },
  {
    id: 'claude-free',
    provider: 'anthropic',
    providerLabel: 'Anthropic / Claude',
    name: 'Claude Free',
    tierGroup: 'free',
    standardPriceUsd: 0,
    priceDisplay: '$0',
    eduPriceUsd: 0,
    eduPriceDisplay: '$0',
    eduAvailability: 'campus-only',
    eduShortTag: 'Ainult campus EDU',
    eduNote:
      'Individuaalset .edu allahindlust ei ole. Claude for Education töötab vaid partnerülikoolide kaudu (pluss tudengite Builder Club programmid).',
    dailyDriverModel: 'Claude Sonnet 5.5',
    heavyModel: 'Claude Fable 5.2',
    limitSummary: 'Range 5-tunni ja nädalalimiit; kuni 5 projekti, Artifacts ja koodikäivitus.',
    limitTip: 'Ära lae sama suurt PDF-i uuesti üles — pane püsifailid Projekti, et säästa 5h kvooti.',
    bestFor: 'Selge kirjutamine, koodijuppide loomine (Artifacts) ja väiksemad projektid tasuta.',
    scores: {
      coding: 3,
      research: 2,
      mathReasoning: 3,
      longContext: 2,
      estonian: 2,
      mediaGen: 1,
      limitEndurance: 1,
      eduPrivacy: 2,
      valueScore: 3,
    },
  },
  {
    id: 'xai-grok-free',
    provider: 'xai',
    providerLabel: 'xAI / Grok',
    name: 'Grok Free (The X Subscription)',
    tierGroup: 'free',
    standardPriceUsd: 0,
    priceDisplay: '$0',
    eduPriceUsd: 0,
    eduPriceDisplay: '$0',
    eduAvailability: 'none',
    eduShortTag: 'Soodus lõpetatud',
    eduNote:
      'xAI lõpetas uute eraisiku tudengisoodustuste vastuvõtu (varasemad liitujad säilitavad tsükli lõpuni). Magistri-/doktoriõpe ja õppejõud saavad taotleda akadeemilisi krediite.',
    dailyDriverModel: 'Grok 4 Fast',
    heavyModel: 'Grok 4.6',
    limitSummary: 'Jagatud dünaamiline tasuta limiit vestlusele, pildile ja X-otsingule (täpseid numbreid ei avaldata).',
    limitTip: 'Kasuta Grok Free reaalajas X-uudiste ja sotsiaalmeedia info kontrollimiseks.',
    bestFor: 'Kiire reaalajas uudiste/X-i otsing ja lühivastused ilma kuutasuta.',
    scores: {
      coding: 2,
      research: 3,
      mathReasoning: 2,
      longContext: 2,
      estonian: 3,
      mediaGen: 2,
      limitEndurance: 1,
      eduPrivacy: 2,
      valueScore: 3,
    },
  },
  {
    id: 'xai-grok-paid',
    provider: 'xai',
    providerLabel: 'xAI / Grok',
    name: 'Grok / X Plus & Premium',
    tierGroup: 'paid-20',
    standardPriceUsd: 8,
    priceDisplay: '$8 / $30 kuus',
    eduPriceUsd: 8,
    eduPriceDisplay: '$8 / $30 kuus',
    eduAvailability: 'none',
    eduShortTag: 'Soodus lõpetatud',
    eduNote:
      'Endine SuperGrok koondati The X Subscription paketti: Plus $8/kuu, Premium (end. SuperGrok) $30/kuu (4× maht + Grok Bot + video), Super $100 (15×), Ultra $200 (50×). Tudengisoodustust uutele liitujatele ei ole.',
    dailyDriverModel: 'Grok 4 Fast',
    heavyModel: 'Grok 4.6',
    limitSummary: 'Jagatud nädalakvoot vestlusele, häälele, Imagine video/pildile ja Grok Buildile.',
    limitTip: 'Kui vajad videoloomet ja 4× suuremat mahtu, maksab Premium $30; kergemaks tööks piisab Plus ($8).',
    bestFor: 'X ökosüsteemi kasutajale, kes tahab reaalajas otsingut, vestlust ja videoloomet ühes paketis.',
    scores: {
      coding: 3,
      research: 4,
      mathReasoning: 3,
      longContext: 3,
      estonian: 3,
      mediaGen: 3,
      limitEndurance: 3,
      eduPrivacy: 1,
      valueScore: 3,
    },
  },
  {
    id: 'qwen-chat',
    provider: 'qwen',
    providerLabel: 'Alibaba / Qwen (Hiina)',
    name: 'Qwen Chat (Free / Lite $4)',
    tierGroup: 'paid-20',
    standardPriceUsd: 4,
    priceDisplay: '$0 / $4 kuus',
    eduPriceUsd: 4,
    eduPriceDisplay: '$0 / $4 kuus',
    eduAvailability: 'none',
    eduShortTag: 'Tasuta / Lite $4',
    eduNote:
      'Hiina teenusepakkuja (Alibaba): veeb (chat.qwen.ai) tasuta koos otsingu, Deep Researchi, Artifacts ja pildi-/videoloomega. Lite ~$4/kuu, Plus ~$19/kuu, Pro ~$99/kuu. Tundlike EL-i/kooliandmete korral eelista EL-i või campus-paketti.',
    dailyDriverModel: 'Qwen4 35B A3B',
    heavyModel: 'Qwen4-Max',
    limitSummary: 'Tasuta veeb (pehme limiit); Lite (~$4) annab suuremad mahud ja krediidid.',
    limitTip: 'Üks soodsamaid tasulisi tasemeid ($4), kui soovid nii teksti, Deep Researchi kui ka pildi-/videoloomet.',
    bestFor: 'Väga soodne $0–$4 Hiina alternatiiv „kõik ühes“ tööks (kood, otsing, loovmeedia).',
    scores: {
      coding: 3,
      research: 3,
      mathReasoning: 3,
      longContext: 3,
      estonian: 2,
      mediaGen: 3,
      limitEndurance: 3,
      eduPrivacy: 1,
      valueScore: 4,
    },
  },
  {
    id: 'kimi-chat',
    provider: 'kimi',
    providerLabel: 'Moonshot / Kimi (Hiina)',
    name: 'Kimi Chat (Free / Plus $19)',
    tierGroup: 'paid-20',
    standardPriceUsd: 19,
    priceDisplay: '$0 / $19 kuus',
    eduPriceUsd: 19,
    eduPriceDisplay: '$0 / $19 kuus',
    eduAvailability: 'none',
    eduShortTag: 'Tasuta / Plus $19',
    eduNote:
      'Hiina tippmudel (Kimi K3.1 Pro, ECI 161.1 — kõrgeim Hiina mudel). Tasuta kimi.com (500MB projektimälu, 1 agent). Plus ~$19/kuu lisab Kimi Code’i ja Agent Swarm’i; Pro $39, Max $99 (1M kontekst).',
    dailyDriverModel: 'Kimi K3',
    heavyModel: 'Kimi K3.1 Pro',
    limitSummary: 'Jagatud Agent Credit Pool; tasuline tase annab mitu paralleelset agenti ja Kimi Code’i.',
    limitTip: 'Hea pikkade dokumentide ja avatud kaaludega agentide jaoks; API hind $2.18/1M.',
    bestFor: 'Kõrgeima ECI-ga Hiina mudel pikkade dokumentide ja agent-töövoogude jaoks.',
    scores: {
      coding: 3,
      research: 4,
      mathReasoning: 4,
      longContext: 4,
      estonian: 2,
      mediaGen: 1,
      limitEndurance: 3,
      eduPrivacy: 1,
      valueScore: 3,
    },
  },
  {
    id: 'glm-zai',
    provider: 'glm',
    providerLabel: 'Z.ai / GLM (Hiina)',
    name: 'Z.ai / GLM (Free / Coding $18)',
    tierGroup: 'paid-20',
    standardPriceUsd: 18,
    priceDisplay: '$0 / $18 kuus',
    eduPriceUsd: 18,
    eduPriceDisplay: '$0 / $18 kuus',
    eduAvailability: 'none',
    eduShortTag: 'Tasuta Flash API',
    eduNote:
      'Zhipu AI rahvusvaheline platvorm (chat.z.ai): veeb ja väiksemad GLM-Flash API mudelid on tasuta. Coding Plan Lite ~$18/kuu (Pro $80, Max $168) töötab otse Cursoris, Claude Code’is ja Cline’is. Arvesta andmete asukohaga.',
    dailyDriverModel: 'GLM-5.3-Flash',
    heavyModel: 'GLM-5.4',
    limitSummary: '5h ja nädalapõhine krediidipakett Coding Plan’is; GLM-5.3-Flash API on ülisoodne ($0.08/1M).',
    limitTip: 'GLM-5.3 (ECI 157.1, $0.40) annab sisuliselt sama taseme kui GLM-5.4 (157.2, $2.15) üle 5× odavamalt.',
    bestFor: 'Soodsaim püsimaksevõimalus Cursor / Claude Code / Cline tüüpi koodiagentidele.',
    scores: {
      coding: 4,
      research: 2,
      mathReasoning: 3,
      longContext: 3,
      estonian: 2,
      mediaGen: 1,
      limitEndurance: 4,
      eduPrivacy: 1,
      valueScore: 4,
    },
  },
  {
    id: 'deepseek-free',
    provider: 'deepseek',
    providerLabel: 'DeepSeek Web',
    name: 'DeepSeek Web / App',
    tierGroup: 'free',
    standardPriceUsd: 0,
    priceDisplay: '$0',
    eduPriceUsd: 0,
    eduPriceDisplay: '$0',
    eduAvailability: 'none',
    eduShortTag: 'Kõigile tasuta',
    eduNote:
      'Tavatarbijale puudub kuutasuline pakett; veebivestlus on tasuta. NB! Tundlike kooli- või uurimisandmete korral arvesta andmepoliitikaga.',
    dailyDriverModel: 'DeepSeek V4.1 Flash 1017',
    heavyModel: 'DeepSeek V4 Pro 0813',
    limitSummary: 'Päevakvoot, ~40k tähemärgi sõnumilimiit ja 7-päevane mitteaktiivse vestluse reegel.',
    limitTip: 'Salvesta tähtsad pikad lahendused lokaalselt enne 7 päeva möödumist (KV-cache aegumine).',
    bestFor: 'Tugev tasuta matemaatika- ja loogikavaru teiste platvormide limiitide kõrvale.',
    scores: {
      coding: 3,
      research: 2,
      mathReasoning: 4,
      longContext: 2,
      estonian: 2,
      mediaGen: 1,
      limitEndurance: 2,
      eduPrivacy: 1,
      valueScore: 4,
    },
  },
  {
    id: 'mistral-vibe-edu',
    provider: 'mistral',
    providerLabel: 'Mistral / Vibe',
    name: 'Vibe Education Pro',
    tierGroup: 'edu',
    standardPriceUsd: 14.99,
    priceDisplay: '$14.99/kuu',
    eduPriceUsd: 5.99,
    eduPriceDisplay: '$5.99/kuu',
    eduAvailability: 'individual-discount',
    eduShortTag: 'EDU −60% (12k)',
    eduNote:
      'Kinnitatud tudengitele $5.99/kuu kuni 12 kuud (tavahind $14.99). Sisaldab suuremaid limiite ja igakuist API krediiti. EL-i teenusepakkuja (Prantsusmaa).',
    dailyDriverModel: 'Mistral 5 Flash Preview',
    heavyModel: 'Mistral Large 4',
    limitSummary: 'Kõrgemad pehmed limiidid + igakuine API krediit (täpseid numbreid ei avaldata).',
    limitTip: 'Kasuta Flash mudelit: odavam ja värskem ECI kui Large 4, venib krediit ~8.5× pikemalt.',
    bestFor: 'Soodsaim täisfunktsionaalne tasuline EL-i pakett tudengitele.',
    scores: {
      coding: 3,
      research: 3,
      mathReasoning: 3,
      longContext: 3,
      estonian: 2,
      mediaGen: 2,
      limitEndurance: 3,
      eduPrivacy: 4,
      valueScore: 4,
    },
  },
  {
    id: 'chatgpt-go',
    provider: 'openai',
    providerLabel: 'OpenAI / ChatGPT',
    name: 'ChatGPT Go',
    tierGroup: 'paid-20',
    standardPriceUsd: 8,
    priceDisplay: '$8/kuu',
    eduPriceUsd: 8,
    eduPriceDisplay: '$8/kuu',
    eduAvailability: 'none',
    eduShortTag: 'Soodustust pole',
    eduNote: 'Tavahind $8/kuu kõigile; tudengisoodustus puudub. Hea vaheaste enne $20 Plus paketti.',
    dailyDriverModel: 'GPT-6.1 Terra',
    heavyModel: 'GPT-6.2 Sol',
    limitSummary: 'Märgatavalt suurem sõnumi- ja failimaht kui Free paketil ilma $20 hinnata.',
    limitTip: 'Kui teed ainult kerget igapäevatööd ja ei vaja rasket süvaanalüüsi, säästad $12/kuu.',
    bestFor: 'Kerge igapäevakasutaja, kellel tasuta limiit jääb natuke kitsaks.',
    scores: {
      coding: 2,
      research: 3,
      mathReasoning: 3,
      longContext: 2,
      estonian: 3,
      mediaGen: 2,
      limitEndurance: 3,
      eduPrivacy: 2,
      valueScore: 4,
    },
  },
  {
    id: 'perplexity-edu',
    provider: 'perplexity',
    providerLabel: 'Perplexity',
    name: 'Perplexity Education Pro',
    tierGroup: 'edu',
    standardPriceUsd: 20,
    priceDisplay: '$20/kuu',
    eduPriceUsd: 10,
    eduPriceDisplay: '$10/kuu',
    eduAvailability: 'individual-discount',
    eduShortTag: 'EDU −50% ($10)',
    eduNote:
      'Kinnitatud tudengitele SheerID kaudu $10/kuu (tavahind $20). Tasuta versioonis vaid mõni Pro Search päevas.',
    dailyDriverModel: 'Best / Auto',
    heavyModel: 'Deep Research',
    limitSummary: 'Rohkelt igapäevaseid Pro Search päringuid koos viidetega + failiüleslaadimised.',
    limitTip: 'Kasuta tavalist Pro Searchi igapäevaseks faktikontrolliks; säästa Deep Research lõpuaruandeks.',
    bestFor: 'Parim spetsialiseeritud tööriist viidetega akadeemiliseks uurimistööks.',
    scores: {
      coding: 2,
      research: 4,
      mathReasoning: 2,
      longContext: 3,
      estonian: 3,
      mediaGen: 1,
      limitEndurance: 3,
      eduPrivacy: 3,
      valueScore: 3,
    },
  },
  {
    id: 'meta-muse-power',
    provider: 'meta',
    providerLabel: 'Meta / Muse',
    name: 'Meta Muse Power',
    tierGroup: 'paid-20',
    standardPriceUsd: 20,
    priceDisplay: '$20/kuu',
    eduPriceUsd: 20,
    eduPriceDisplay: '$20/kuu',
    eduAvailability: 'none',
    eduShortTag: 'Soodustust pole',
    eduNote:
      'Muse Power ($20/kuu, ~500M nädalatokenit) ja Maximum ($100/kuu, ~3B nädalatokenit). API: Muse Video 2 $0.08/sek (~$2.40 / 30s 720p), Muse Image 2 $0.01/pilt.',
    dailyDriverModel: 'Muse Ember 1.1',
    heavyModel: 'Muse Video 2 / Wonder',
    limitSummary: 'Suur ~500M nädalakvoot Muse Video 2 ja Image 2 loomeks ning tekstitööks.',
    limitTip: 'Tee stsenaarium ja tekstitöö Ember 1.1 peal (57× odavam), et säästa kvooti video klippidele.',
    bestFor: 'Parim $20 pakett video- ja pilditootmiseks (Muse Video 2) ning loovprojektideks.',
    scores: {
      coding: 2,
      research: 2,
      mathReasoning: 2,
      longContext: 3,
      estonian: 3,
      mediaGen: 4,
      limitEndurance: 4,
      eduPrivacy: 1,
      valueScore: 3,
    },
  },
  {
    id: 'chatgpt-plus',
    provider: 'openai',
    providerLabel: 'OpenAI / ChatGPT',
    name: 'ChatGPT Plus',
    tierGroup: 'paid-20',
    standardPriceUsd: 20,
    priceDisplay: '$20/kuu',
    eduPriceUsd: 20,
    eduPriceDisplay: '$20/kuu',
    eduAvailability: 'campus-only',
    eduShortTag: 'Campus ChatGPT Edu',
    eduNote:
      'Tavahind $20/kuu. Kontrolli esmalt ülikooli IT-st, kas kool pakub ChatGPT Edu tööruumi tasuta (kõrgemad limiidid, ei treeni sinu andmetel).',
    dailyDriverModel: 'GPT-6.1 Terra',
    heavyModel: 'GPT-6.3 Astra',
    limitSummary: 'Laiaulatuslik igapäevane kasutus, Deep Research, failid, mälu ja pildiloomine.',
    limitTip: 'Kasuta GPT-6.1 Terra või GPT-6.2 Sol mudelit 80% tööst (4×–8× väiksem kulu kui Astra).',
    bestFor: 'Parim universaalne $20 „kõik ühes“ tellimus nii tööks, koodiks kui teaduseks.',
    scores: {
      coding: 4,
      research: 4,
      mathReasoning: 4,
      longContext: 3,
      estonian: 4,
      mediaGen: 3,
      limitEndurance: 3,
      eduPrivacy: 2,
      valueScore: 3,
    },
  },
  {
    id: 'claude-pro',
    provider: 'anthropic',
    providerLabel: 'Anthropic / Claude',
    name: 'Claude Pro',
    tierGroup: 'paid-20',
    standardPriceUsd: 20,
    priceDisplay: '$20/kuu ($17/a)',
    eduPriceUsd: 20,
    eduPriceDisplay: '$20/kuu ($17/a)',
    eduAvailability: 'campus-only',
    eduShortTag: 'Ainult campus EDU',
    eduNote:
      'Aastapakett on $17/kuu ($200/a). Tudengisoodustust eraisikule ei ole — ainult partnerülikoolide Claude for Education kaudu.',
    dailyDriverModel: 'Claude Sonnet 5.5',
    heavyModel: 'Claude Fable 5.2',
    limitSummary: 'Rolling 5-tunni ja nädalalimiit; sisaldab Claude Code’i ja projekte.',
    limitTip: 'Alusta uue ülesande korral uut vestlust ja kasuta Sonnet 5.5 — limiit püsib ~4× kauem kui Fable 5.2 peal.',
    bestFor: 'Parim $20 pakett tarkvaraarenduseks (Claude Code) ja keeruliseks kirjutamiseks.',
    scores: {
      coding: 4,
      research: 3,
      mathReasoning: 4,
      longContext: 4,
      estonian: 3,
      mediaGen: 1,
      limitEndurance: 2,
      eduPrivacy: 2,
      valueScore: 3,
    },
  },
  {
    id: 'openrouter-api',
    provider: 'deepseek',
    providerLabel: 'OpenRouter Pay-As-You-Go',
    name: 'OpenRouter API ($20 eelarve)',
    tierGroup: 'heavy-api',
    standardPriceUsd: 20,
    priceDisplay: '$0–$20 kulu',
    eduPriceUsd: 20,
    eduPriceDisplay: '$0–$20 kulu',
    eduAvailability: 'none',
    eduShortTag: 'Maksa palju kasutad',
    eduNote:
      'Kuutasu puudub (laadimisel ~5.5% maksetasu). Ligipääs nii tasuta `:free` mudelitele (20 päringut/min) kui odavatele tippmudelitele.',
    dailyDriverModel: 'DeepSeek V4.1 Flash 1017',
    heavyModel: 'GPT-6.3 Astra',
    limitSummary: 'Pole 5-tunni lukustust! $20 eest ~114M segatokenit DeepSeek Flash / Mistral 5 Flash mudeliga.',
    limitTip: 'Kõige kindlam viis, et limiit ei lõppeks keset tööd: maksad vaid tegelike tokenite eest.',
    bestFor: 'Tehnoloogiahuvilisele või raskeks mahutööks, kus kuupaketi limiidid saavad kogu aeg otsa.',
    scores: {
      coding: 4,
      research: 2,
      mathReasoning: 4,
      longContext: 4,
      estonian: 3,
      mediaGen: 2,
      limitEndurance: 4,
      eduPrivacy: 2,
      valueScore: 4,
    },
  },
  {
    id: 'pro-max-tier',
    provider: 'anthropic',
    providerLabel: 'Claude Max / ChatGPT Pro',
    name: 'Max / Pro raskekasutus',
    tierGroup: 'heavy-api',
    standardPriceUsd: 100,
    priceDisplay: '$100+/kuu',
    eduPriceUsd: 100,
    eduPriceDisplay: '$100+/kuu',
    eduAvailability: 'none',
    eduShortTag: 'EDU soodust pole',
    eduNote:
      'Mõeldud täiskohaga arendajatele ja agent-töövoogudele. Tavalisel tudengil tasub esmalt kombineerida $20 pakett + $10–20 API varu.',
    dailyDriverModel: 'Claude Sonnet 5.5',
    heavyModel: 'Claude Fable 5.2',
    limitSummary: '~5× suurem kasutusmaht kui Pro/Plus, prioriteet tipptundidel, kaasas agendi-tööriistad.',
    limitTip: 'Töötab ära vaid siis, kui lööd $20 paketi limiidi täis peaaegu iga päev.',
    bestFor: 'Täiskohaga tarkvaraarendajad ja intensiivsed igapäevased AI-agentide kasutajad.',
    scores: {
      coding: 4,
      research: 4,
      mathReasoning: 4,
      longContext: 4,
      estonian: 4,
      mediaGen: 3,
      limitEndurance: 4,
      eduPrivacy: 2,
      valueScore: 2,
    },
  },
];

export function findModelByName(models: ModelRecord[], targetName: string): ModelRecord | null {
  const exact = models.find((m) => m.name.toLowerCase() === targetName.toLowerCase());
  if (exact) return exact;
  const loose = targetName.toLowerCase();
  return models.find((m) => m.name.toLowerCase().includes(loose)) ?? null;
}

export function getEffectivePrice(plan: SubscriptionPlan, isStudent: boolean): number | null {
  return isStudent ? plan.eduPriceUsd : plan.standardPriceUsd;
}

// Transparent quota-burn helpers (baseline: $1.00 / 1M blended tokens = 1× burn speed;
// illustrative 5-hour rolling window assumes ~$1 compute equivalent at 4,000 tokens/turn -> 250 / price)
export function estimateTurnsPerWindow(blendedPricePer1M: number | null | undefined): number | null {
  if (!blendedPricePer1M || blendedPricePer1M <= 0) return null;
  return Math.max(1, Math.round(250 / blendedPricePer1M));
}

export function formatBurnSpeed(blendedPricePer1M: number | null | undefined): string {
  if (!blendedPricePer1M || blendedPricePer1M <= 0) return '—';
  if (blendedPricePer1M >= 10) return `${Math.round(blendedPricePer1M)}×`;
  if (blendedPricePer1M >= 1) return `${blendedPricePer1M.toFixed(1).replace(/\.0$/, '')}×`;
  return `${blendedPricePer1M.toFixed(2)}×`;
}

export function burnTierLabel(
  blendedPricePer1M: number | null | undefined
): { text: string; tone: 'heavy' | 'mid' | 'light' } {
  if (!blendedPricePer1M || blendedPricePer1M >= 6) {
    return { text: 'Põletab kiirelt', tone: 'heavy' };
  }
  if (blendedPricePer1M >= 1) {
    return { text: 'Tasakaalus', tone: 'mid' };
  }
  return { text: 'Kestab kaua', tone: 'light' };
}

// Reasoning-effort (Light / Medium / High) quota-burn helpers.
// OpenAI, Anthropic, and Google all bill hidden thinking tokens as output tokens.
// Standard turn = 3,000 input tokens + 1,000 visible output tokens + hidden thinking tokens.
export type ReasoningEffort = 'light' | 'medium' | 'high';
export type EffortMode = ReasoningEffort | 'compare';

export const EFFORT_META: Record<
  ReasoningEffort,
  { label: string; short: string; inputTok: number; outputTok: number; thinkingTok: number }
> = {
  light: { label: 'Light', short: 'L', inputTok: 3000, outputTok: 1000, thinkingTok: 0 },
  medium: { label: 'Medium', short: 'M', inputTok: 3000, outputTok: 3500, thinkingTok: 2500 },
  high: { label: 'High', short: 'H', inputTok: 3000, outputTok: 10000, thinkingTok: 9000 },
};

export function computeTurnCostUsd(
  model: ModelRecord | null | undefined,
  effort: ReasoningEffort
): number | null {
  if (!model) return null;
  const meta = EFFORT_META[effort];
  const inP = model.inputPricePer1M;
  const outP = model.outputPricePer1M;
  if (inP !== null && outP !== null && inP >= 0 && outP >= 0) {
    const cost = (meta.inputTok * inP + meta.outputTok * outP) / 1_000_000;
    return cost > 0 ? cost : null;
  }
  if (model.blendedPricePer1M && model.blendedPricePer1M > 0) {
    // Fallback multiplier if split input/output pricing missing
    const mult = effort === 'light' ? 1 : effort === 'medium' ? 2.25 : 5.5;
    return (4000 * model.blendedPricePer1M * mult) / 1_000_000;
  }
  return null;
}

// Normalized so 1× = Light turn (4,000 tok) at $1.00 / 1M blended (= $0.004 / turn)
export function computeEffortBurnRate(
  model: ModelRecord | null | undefined,
  effort: ReasoningEffort
): number | null {
  const turnCost = computeTurnCostUsd(model, effort);
  if (turnCost === null) return null;
  return turnCost / 0.004;
}

// Illustrative turns in a ~$1 compute-equivalent 5-hour rolling window
export function estimateTurnsForEffort(
  model: ModelRecord | null | undefined,
  effort: ReasoningEffort
): number | null {
  const turnCost = computeTurnCostUsd(model, effort);
  if (turnCost === null || turnCost <= 0) return null;
  return Math.max(1, Math.round(1.0 / turnCost));
}

export function recommendPlans(
  useCaseIds: UseCaseId[],
  budget: BudgetTier,
  isStudent: boolean,
  models: ModelRecord[]
): RecommendationResult {
  const activeIds: UseCaseId[] = useCaseIds.length > 0 ? useCaseIds : ['study-research'];
  const selectedOptions = activeIds
    .map((id) => USE_CASE_OPTIONS.find((u) => u.id === id))
    .filter((x): x is UseCaseOption => x !== undefined);

  // Sum weights across all selected use cases
  const combinedWeights: Partial<Record<NeedKey, number>> = {};
  for (const opt of selectedOptions) {
    for (const [k, w] of Object.entries(opt.weights)) {
      const key = k as NeedKey;
      combinedWeights[key] = (combinedWeights[key] ?? 0) + (w ?? 0);
    }
  }

  const eligiblePlans = isStudent
    ? SUBSCRIPTION_PLANS
    : SUBSCRIPTION_PLANS.filter((p) => p.tierGroup !== 'edu');

  const withinBudget = (plan: SubscriptionPlan): boolean => {
    const price = getEffectivePrice(plan, isStudent);
    if (budget === 'free') return price === 0;
    if (budget === 'under10') return price !== null && price <= 10;
    if (budget === 'under20') return price !== null && price <= 20;
    return true;
  };

  const scorePlan = (plan: SubscriptionPlan, weights: Partial<Record<NeedKey, number>>): number => {
    let total = 0;
    for (const [k, w] of Object.entries(weights)) {
      total += plan.scores[k as NeedKey] * (w ?? 0);
    }
    const price = getEffectivePrice(plan, isStudent);
    if (isStudent && plan.eduAvailability === 'individual-free') total += 1.5;
    if (budget === 'heavy' && plan.tierGroup === 'heavy-api') total += 3.5;
    if (budget !== 'free' && price === 0 && plan.tierGroup === 'free') total -= 1.0;
    return total;
  };

  const candidates = eligiblePlans.filter(withinBudget);
  const pool = candidates.length > 0 ? candidates : eligiblePlans;
  const ranked = [...pool].sort((a, b) => scorePlan(b, combinedWeights) - scorePlan(a, combinedWeights));

  const primaryPlan = ranked[0];

  // For multi-select, pick the best complementary provider covering primaryPlan's weakest selected need
  let secondaryPlan: SubscriptionPlan | null = null;
  let secondaryReason: string | null = null;
  if (selectedOptions.length > 1) {
    const activeKeys = (Object.entries(combinedWeights) as Array<[NeedKey, number]>)
      .sort((a, b) => b[1] - a[1]);
    const weakGap = activeKeys.find(([k]) => primaryPlan.scores[k] <= 2);
    if (weakGap) {
      const gapKey = weakGap[0];
      const gapLabel = NEED_COLUMNS.find((c) => c.key === gapKey)?.label ?? gapKey;
      const compPool = pool.filter((p) => p.id !== primaryPlan.id && p.provider !== primaryPlan.provider);
      secondaryPlan =
        [...compPool].sort(
          (a, b) => b.scores[gapKey] - a.scores[gapKey] || scorePlan(b, combinedWeights) - scorePlan(a, combinedWeights)
        )[0] ?? null;
      if (secondaryPlan && secondaryPlan.scores[gapKey] > primaryPlan.scores[gapKey]) {
        secondaryReason = `Katab nõrgema koha („${gapLabel}“)`;
      }
    }
  }
  if (!secondaryPlan) {
    secondaryPlan = ranked.find((p) => p.id !== primaryPlan.id && p.provider !== primaryPlan.provider) ?? null;
  }

  const freePool = eligiblePlans.filter(
    (p) => getEffectivePrice(p, isStudent) === 0 && p.id !== primaryPlan.id
  );
  const freeBackupPlan =
    freePool.sort((a, b) => scorePlan(b, combinedWeights) - scorePlan(a, combinedWeights))[0] ??
    SUBSCRIPTION_PLANS.find((p) => p.id === 'deepseek-free')!;

  const tierPair =
    PROVIDER_TIER_PAIRS.find((t) => t.provider === primaryPlan.provider) ??
    PROVIDER_TIER_PAIRS.find((t) => t.provider === 'openai') ??
    null;

  const heavyModel = tierPair ? findModelByName(models, tierPair.heavyModelName) : null;
  const sweetSpotModel = tierPair ? findModelByName(models, tierPair.sweetSpotModelName) : null;

  const burnMultiplier =
    heavyModel?.blendedPricePer1M && sweetSpotModel?.blendedPricePer1M && sweetSpotModel.blendedPricePer1M > 0
      ? heavyModel.blendedPricePer1M / sweetSpotModel.blendedPricePer1M
      : null;
  const eciRetentionPct =
    heavyModel?.eci && sweetSpotModel?.eci && heavyModel.eci > 0
      ? (sweetSpotModel.eci / heavyModel.eci) * 100
      : null;

  return {
    primaryPlan,
    secondaryPlan,
    secondaryReason,
    freeBackupPlan,
    tierPair,
    burnMultiplier,
    eciRetentionPct,
    heavyModel,
    sweetSpotModel,
    selectedLabels: selectedOptions.map((o) => o.label),
  };
}
