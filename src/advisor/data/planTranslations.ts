import type { Lang } from '../../i18n/lang';
import type { NeedKey, ProviderKey, SubscriptionPlan, UseCaseId } from './plans';

export const NEED_LABELS_EN: Record<NeedKey, { label: string; shortDomain: string; description: string }> = {
  coding: {
    label: 'Coding',
    shortDomain: 'IDE & code',
    description: 'Suitability for software engineering, debugging, IDE integration, and large codebases.',
  },
  research: {
    label: 'Research',
    shortDomain: 'Web & citations',
    description: 'Web search, source verification, deep synthesis, and academic summarizing.',
  },
  mathReasoning: {
    label: 'Math & Logic',
    shortDomain: 'STEM reasoning',
    description: 'Multi-step reasoning, proofs, competition math, and structured data analysis.',
  },
  longContext: {
    label: 'Long Context',
    shortDomain: 'PDFs & repos',
    description: 'Ability to process long textbooks, PDFs, logs, and multiple documents together.',
  },
  estonian: {
    label: 'Estonian',
    shortDomain: 'EKI benchmark',
    description: 'Performance on the Estonian Language Institute benchmark (mõõdupuu.eki.ee): grammar, terms, idioms, facts.',
  },
  mediaGen: {
    label: 'Video & Image',
    shortDomain: 'Creative media',
    description: 'Video and image generation (e.g., Muse Video 2, Muse Image 2, Veo/Imagen). Text ECI does not measure this.',
  },
  limitEndurance: {
    label: 'Limit Endurance',
    shortDomain: 'Lasts longer',
    description: 'How well the plan handles heavy daily usage before hitting 5h or daily caps.',
  },
  eduPrivacy: {
    label: 'EDU / Privacy',
    shortDomain: 'Student perks',
    description: 'Availability of free or discounted EDU plans and non-training privacy terms.',
  },
  valueScore: {
    label: 'Value Score',
    shortDomain: 'Cost vs utility',
    description: 'Overall value per dollar factoring in quality, capacity, and student discounts.',
  },
};

export const USE_CASE_LABELS_EN: Record<UseCaseId, { label: string; shortHint: string }> = {
  'study-research': { label: 'Study & research', shortHint: 'Sources, citations, exam prep' },
  'coding-ide': { label: 'Coding & IDE', shortHint: 'Projects, debugging, Git' },
  'math-science': { label: 'Math & science', shortHint: 'Proofs, STEM, hard tasks' },
  'everyday-writing': { label: 'Daily writing & work', shortHint: 'Emails, summaries, translation' },
  'long-pdfs': { label: 'Long PDFs & context', shortHint: 'Books, contracts, full repos' },
  'estonian-lang': { label: 'Estonian & local facts', shortHint: 'EKI benchmark (grammar, trivia)' },
  'video-media': { label: 'Video, image & media', shortHint: 'Muse Video 2, clips, images' },
  'heavy-agents': { label: 'Agents & heavy volume', shortHint: 'Continuous workflows, no waits' },
};

export const PROVIDER_QUOTA_EN: Record<ProviderKey, string> = {
  openai: 'GPT-6.2 Sol ($4/1M, ECI 168.5) and GPT-6.1 Terra ($2/1M, ECI 167.1) burn 4×–8× slower than GPT-6.3/6.2 Astra ($16/1M).',
  anthropic: 'Claude 5-hour and weekly quotas drain ~4× slower on Sonnet 5.5 than on Fable 5.2 (Opus 5.5 is a 2× mid-tier).',
  google: '1M context stays intact; Hydrogen (and 3.8 Flash) extend Pro/Plus limits 2.7×–4.8× vs Carbon.',
  xai: 'Grok 4 Fast ($0.275/1M) stretches the X Subscription weekly pool ~11× further than Grok 4.6 ($3.00/1M).',
  meta: 'For Meta text work, Muse Ember 1.1 is ~57× cheaper than Muse Wonder. Video model Muse Video 2 is billed separately at $0.08/sec.',
  mistral: 'Mistral 5 Flash is both cheaper and higher ECI than Large 4.',
  glm: 'GLM-5.3 (ECI 157.1, $0.40) is 5.3× cheaper than GLM-5.4 (157.2, $2.15); GLM-5.3-Flash ($0.08) is 27.7× cheaper.',
  deepseek: 'On API, $20 buys ~114M blended tokens with zero 5-hour lockout.',
  github: 'Keep inline IDE autocomplete in Copilot Free/Student and save chat credits for complex tasks.',
  perplexity: 'Use standard Pro Search for daily fact-checks and reserve Deep Research for final synthesis.',
  qwen: 'Free web tier covers search, Deep Research, and creative media; Lite is ~$4/mo.',
  kimi: 'Strong open-weight agent ecosystem; Plus ($19/mo) unlocks Kimi Code & Agent Swarm.',
};

interface PlanTextEn {
  name?: string;
  priceDisplay?: string;
  eduPriceDisplay?: string;
  eduShortTag: string;
  eduNote: string;
  limitSummary: string;
  limitTip: string;
  bestFor: string;
}

export const PLAN_TEXT_EN: Record<string, PlanTextEn> = {
  'gemini-edu-eu': {
    name: 'Gemini AI Plus (EDU EU / Intl.)',
    priceDisplay: '~$5/mo',
    eduPriceDisplay: '$0 / 12 mo',
    eduShortTag: 'EDU free 12m',
    eduNote: 'International/EU (incl. Estonia) offer via SheerID until Dec 31, 2026: 2× limits, Study Notebooks, 400 GB storage. US students get AI Pro (4× limits, 5 TB, Workspace). Card required — cancel before 12 months end.',
    limitSummary: '2× higher limits than standard free (US AI Pro: 4×).',
    limitTip: 'Use Study Notebooks + Hydrogen/Flash for long PDFs and coursework.',
    bestFor: 'Best $0 student plan in Europe for studying, long documents, and cloud storage.',
  },
  'github-copilot-edu': {
    name: 'Copilot Student Pack',
    priceDisplay: '$10/mo',
    eduPriceDisplay: '$0 (student)',
    eduShortTag: 'EDU free',
    eduNote: 'Verified students via GitHub Education / Student Developer Pack get unlimited IDE completions plus GitHub AI Credits. Chat/agents use auto model selection.',
    limitSummary: 'Unlimited inline completions; capped AI Credits for chat/agents.',
    limitTip: 'Keep autocomplete free in Copilot and handle heavy architecture planning in another model.',
    bestFor: 'Essential $0 baseline tool for every software engineering student.',
  },
  'meta-muse-free': {
    name: 'Meta Muse Free',
    priceDisplay: '$0',
    eduPriceDisplay: '$0',
    eduShortTag: 'Free for all',
    eduNote: 'No separate EDU tier; the Muse app (and Instagram/WhatsApp/Messenger Meta AI) provides a rolling free allowance for Muse Video 2 and Muse Image 2.',
    limitSummary: 'Rolling free quota for Muse Video 2 clips (up to 30s 720p) and images.',
    limitTip: 'Use the free allowance for prototyping and short clips; API is $0.08/sec.',
    bestFor: 'Best $0 choice specifically for video and image generation (Muse Video 2 & Image 2).',
  },
  'chatgpt-free': {
    priceDisplay: '$0',
    eduPriceDisplay: '$0',
    eduShortTag: 'No permanent EDU',
    eduNote: 'No ongoing individual student discount (the US 4-month promo ended Oct 31, 2026). Campus-wide ChatGPT Edu is available only through subscribing universities.',
    limitSummary: 'Strictly capped messages in rolling multi-hour windows with peak throttling.',
    limitTip: 'Combine related questions into one clear prompt so you do not burn message turns.',
    bestFor: 'Light daily help, Study Mode, and quick web search at zero cost.',
  },
  'claude-free': {
    priceDisplay: '$0',
    eduPriceDisplay: '$0',
    eduShortTag: 'Campus EDU only',
    eduNote: 'No individual .edu discount. Claude for Education is available only via partner universities (plus student Builder Clubs).',
    limitSummary: 'Strict 5-hour and weekly rolling caps; up to 5 Projects, Artifacts, and code execution.',
    limitTip: 'Upload persistent PDFs once into a Project instead of re-attaching them every chat.',
    bestFor: 'Clear writing, Artifacts prototypes, and small projects for free.',
  },
  'xai-grok-free': {
    name: 'Grok Free (The X Subscription)',
    priceDisplay: '$0',
    eduPriceDisplay: '$0',
    eduShortTag: 'Discount discontinued',
    eduNote: 'xAI discontinued new individual student discount sign-ups. Grad students, PhDs, and faculty may request academic research grants.',
    limitSummary: 'Dynamic shared free cap across chat, images, and live X search (unpublished limits).',
    limitTip: 'Reserve Grok Free for real-time X news and social trend checks.',
    bestFor: 'Fast real-time X/news lookups and short answers without a subscription.',
  },
  'xai-grok-paid': {
    name: 'Grok / X Plus & Premium',
    priceDisplay: '$8 / $30 mo',
    eduPriceDisplay: '$8 / $30 mo',
    eduShortTag: 'Discount discontinued',
    eduNote: 'Legacy SuperGrok merged into The X Subscription: Plus $8/mo, Premium $30/mo (4× pool + Grok Bot + video), Super $100 (15×), Ultra $200 (50×). No new student discounts.',
    limitSummary: 'Shared weekly pool across chat, voice, Imagine video/image, and Grok Build.',
    limitTip: 'Choose Premium ($30) only if you need video and 4× capacity; Plus ($8) covers light chat.',
    bestFor: 'X ecosystem users wanting live search, chat, and video generation in one plan.',
  },
  'qwen-chat': {
    name: 'Qwen Chat (Free / Lite $4)',
    priceDisplay: '$0 / $4 mo',
    eduPriceDisplay: '$0 / $4 mo',
    eduShortTag: 'Free / Lite $4',
    eduNote: 'Chinese provider (Alibaba): web (chat.qwen.ai) is free with search, Deep Research, Artifacts, and image/video. Lite ~$4/mo, Plus ~$19/mo, Pro ~$99/mo. Prefer EU/campus plans for sensitive GDPR data.',
    limitSummary: 'Free web tier (soft caps); Lite (~$4) adds higher quotas and monthly credits.',
    limitTip: 'One of the cheapest paid all-in-one tiers ($4) combining text, search, and media.',
    bestFor: 'Ultra-budget $0–$4 Chinese all-in-one option (code, search, creative media).',
  },
  'kimi-chat': {
    name: 'Kimi Chat (Free / Plus $19)',
    priceDisplay: '$0 / $19 mo',
    eduPriceDisplay: '$0 / $19 mo',
    eduShortTag: 'Free / Plus $19',
    eduNote: 'Top Chinese ECI model (Kimi K3.1 Pro, ECI 161.1). Free kimi.com (500MB project storage, 1 agent). Plus ~$19/mo adds Kimi Code & Agent Swarm; Pro $39, Max $99 (1M context).',
    limitSummary: 'Shared Agent Credit Pool; paid tiers unlock parallel agents and Kimi Code.',
    limitTip: 'Great for long documents and open-weight agent workflows ($2.18/1M API).',
    bestFor: 'Highest-scoring Chinese model for long docs and agentic research.',
  },
  'glm-zai': {
    name: 'Z.ai / GLM (Free / Coding $18)',
    priceDisplay: '$0 / $18 mo',
    eduPriceDisplay: '$0 / $18 mo',
    eduShortTag: 'Free Flash API',
    eduNote: 'Zhipu AI international platform (chat.z.ai): free web chat and free smaller GLM-Flash API models. Coding Plan Lite ~$18/mo (Pro $80, Max $168) plugs into Cursor, Claude Code, and Cline.',
    limitSummary: '5h & weekly credit windows in Coding Plan; GLM-5.3-Flash API costs $0.08/1M.',
    limitTip: 'GLM-5.3 (ECI 157.1, $0.40) nearly matches GLM-5.4 (157.2, $2.15) at 5.3× lower burn.',
    bestFor: 'Cheapest flat-rate coding subscription for Cursor / Claude Code / Cline workflows.',
  },
  'deepseek-free': {
    name: 'DeepSeek Web / App',
    priceDisplay: '$0',
    eduPriceDisplay: '$0',
    eduShortTag: 'Free for all',
    eduNote: 'No consumer monthly plan; web chat is free. Mind data residency and privacy policy for sensitive academic or enterprise data.',
    limitSummary: 'Daily quota, ~40k char message cap, and 7-day inactive chat cache rule.',
    limitTip: 'Export important long solutions locally before chats expire after 7 days.',
    bestFor: 'Strong free math and reasoning backup alongside Western plan limits.',
  },
  'mistral-vibe-edu': {
    name: 'Vibe Education Pro',
    priceDisplay: '$14.99/mo',
    eduPriceDisplay: '$5.99/mo',
    eduShortTag: 'EDU −60% (12m)',
    eduNote: 'Verified higher-ed students pay $5.99/mo for up to 12 months (regular $14.99). Includes higher caps and monthly API credits. EU-based provider (France).',
    limitSummary: 'Higher soft limits + monthly API credit (exact caps unpublished).',
    limitTip: 'Use Mistral 5 Flash: higher ECI and ~8.5× lower burn than Large 4.',
    bestFor: 'Best-value paid EU-based subscription for students.',
  },
  'chatgpt-go': {
    priceDisplay: '$8/mo',
    eduPriceDisplay: '$8/mo',
    eduShortTag: 'No discount',
    eduNote: 'Standard $8/mo for everyone; no student discount. Good stepping stone below the $20 Plus tier.',
    limitSummary: 'Noticeably higher message and file allowances than Free without paying $20.',
    limitTip: 'Saves $12/mo if you do light daily work and rarely need deep reasoning.',
    bestFor: 'Light daily users who outgrow Free caps occasionally.',
  },
  'perplexity-edu': {
    name: 'Perplexity Education Pro',
    priceDisplay: '$20/mo',
    eduPriceDisplay: '$10/mo',
    eduShortTag: 'EDU −50% ($10)',
    eduNote: 'Verified students get Education Pro for $10/mo via SheerID (regular $20). Free tier only allows a few Pro Searches daily.',
    limitSummary: 'Generous daily cited Pro Searches plus file uploads.',
    limitTip: 'Use standard Pro Search daily and save Deep Research for final reports.',
    bestFor: 'Best dedicated tool for citation-backed academic research.',
  },
  'meta-muse-power': {
    name: 'Meta Muse Power',
    priceDisplay: '$20/mo',
    eduPriceDisplay: '$20/mo',
    eduShortTag: 'No discount',
    eduNote: 'Muse Power ($20/mo, ~500M weekly tokens) and Maximum ($100/mo, ~3B tokens). API: Muse Video 2 $0.08/sec (~$2.40 / 30s 720p), Muse Image 2 $0.01/image.',
    limitSummary: 'Large ~500M weekly token pool covering Muse Video 2, Image 2, and text.',
    limitTip: 'Draft scripts with Ember 1.1 (57× cheaper) to save your quota for video renders.',
    bestFor: 'Best $20 plan for video & image production (Muse Video 2) and creative projects.',
  },
  'chatgpt-plus': {
    priceDisplay: '$20/mo',
    eduPriceDisplay: '$20/mo',
    eduShortTag: 'Campus ChatGPT Edu',
    eduNote: 'Regular $20/mo. Check your university IT first to see if campus-wide ChatGPT Edu is offered free (higher limits, no training).',
    limitSummary: 'Broad daily usage, Deep Research, file uploads, memory, and image generation.',
    limitTip: 'Run 80% of tasks on GPT-6.1 Terra or GPT-6.2 Sol (4×–8× slower burn than Astra).',
    bestFor: 'Best all-round $20 subscription for coding, research, and daily work.',
  },
  'claude-pro': {
    priceDisplay: '$20/mo ($17/yr)',
    eduPriceDisplay: '$20/mo ($17/yr)',
    eduShortTag: 'Campus EDU only',
    eduNote: 'Annual billing is $17/mo ($200/yr). No individual student discount — only partner campus Claude for Education.',
    limitSummary: 'Rolling 5-hour and weekly limits; includes Claude Code and Projects.',
    limitTip: 'Start fresh chats for new tasks and stay on Sonnet 5.5 (~4× longer quota than Fable 5.2).',
    bestFor: 'Best $20 plan for software engineering (Claude Code) and nuanced writing.',
  },
  'openrouter-api': {
    name: 'OpenRouter API ($20 budget)',
    priceDisplay: '$0–$20 usage',
    eduPriceDisplay: '$0–$20 usage',
    eduShortTag: 'Pay as you go',
    eduNote: 'No monthly fee (~5.5% card top-up fee). Access to `:free` models (20 req/min) plus ultra-cheap frontier API models.',
    limitSummary: 'Zero 5-hour lockouts! $20 buys ~114M blended tokens on DeepSeek/Mistral Flash.',
    limitTip: 'Safest way to avoid hitting rate caps mid-deadline: pay strictly for tokens used.',
    bestFor: 'Builders and heavy users tired of hitting subscription window caps.',
  },
  'pro-max-tier': {
    name: 'Max / Pro heavy tier',
    priceDisplay: '$100+/mo',
    eduPriceDisplay: '$100+/mo',
    eduShortTag: 'No EDU discount',
    eduNote: 'Built for full-time developers and heavy agent workflows. Students are usually better off pairing a $20 plan with $10–20 API credit.',
    limitSummary: '~5× Pro/Plus usage allowance, peak priority, full agent tooling.',
    limitTip: 'Only pays off if you hit $20 plan limits almost every single day.',
    bestFor: 'Full-time engineers running intensive daily AI agent sessions.',
  },
};

export function localizePlan(plan: SubscriptionPlan, lang: Lang): SubscriptionPlan {
  if (lang === 'et') return plan;
  const tr = PLAN_TEXT_EN[plan.id];
  if (!tr) return plan;
  return {
    ...plan,
    name: tr.name ?? plan.name,
    priceDisplay: tr.priceDisplay ?? plan.priceDisplay,
    eduPriceDisplay: tr.eduPriceDisplay ?? plan.eduPriceDisplay,
    eduShortTag: tr.eduShortTag,
    eduNote: tr.eduNote,
    limitSummary: tr.limitSummary,
    limitTip: tr.limitTip,
    bestFor: tr.bestFor,
  };
}

export function localizeBurnTier(
  text: string,
  lang: Lang
): string {
  if (lang === 'et') return text;
  if (text === 'Põletab kiirelt') return 'Burns fast';
  if (text === 'Tasakaalus') return 'Balanced';
  return 'Lasts long';
}
