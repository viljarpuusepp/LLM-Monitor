import type { BenchmarkDef, ModelRecord } from '../types/llm';
import type { Lang } from '../i18n/lang';

export function formatPrice(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  if (val === 0) return '$0.00';
  if (val < 0.1) return `$${val.toFixed(3)}`;
  if (val < 100) return `$${val.toFixed(2)}`;
  return `$${val.toFixed(1)}`;
}

export function formatPriceSource(source: string | null | undefined, lang: Lang = 'en'): string {
  if (!source) return '—';
  if (source === 'openrouter-live') {
    return lang === 'et' ? 'OpenRouter (otse)' : 'OpenRouter (live)';
  }
  if (source === 'openrouter') return 'OpenRouter';
  if (source === 'models.dev') return 'Models.dev';
  return source;
}

export function formatPriceShort(val: number): string {
  if (val < 0.1) return `$${val.toFixed(2)}`;
  if (val < 1) return `$${val.toFixed(2)}`;
  if (Number.isInteger(val)) return `$${val}`;
  return `$${val.toFixed(1)}`;
}

export function formatContext(tokens: number | null | undefined): string {
  if (!tokens || tokens <= 0) return '—';
  if (tokens >= 1_000_000) {
    const m = tokens / 1_000_000;
    return m >= 1.95 ? `${m.toFixed(1)}M` : `${m.toFixed(m === 1 ? 0 : 1)}M`;
  }
  return `${Math.round(tokens / 1000)}K`;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function scrollToSection(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

export function formatDateShort(iso: string | null | undefined, lang: Lang = 'en'): string {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') ? iso : `${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === 'et' ? 'et-EE' : 'en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDateFull(iso: string | null | undefined, lang: Lang = 'en'): string {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') ? iso : `${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === 'et' ? 'et-EE' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatPct(val: number | null | undefined, digits = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return `${val.toFixed(digits)}%`;
}

export function downloadModelsCsv(models: ModelRecord[], benchmarks: BenchmarkDef[]): void {
  const headers = [
    'id',
    'name',
    'organization',
    'country',
    'release_date',
    'weight_type',
    'eci',
    'eci_ci_low',
    'eci_ci_high',
    'input_price_per_1m_usd',
    'output_price_per_1m_usd',
    'blended_price_per_1m_usd',
    'price_source',
    'context_length',
    'has_free_tier',
    ...benchmarks.map((b) => `bench_${b.id}`),
  ];

  const escape = (v: string | number | boolean | null | undefined): string => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const rows = models.map((m) =>
    [
      m.id,
      m.name,
      m.organization,
      m.country,
      m.releaseDate,
      m.weightType,
      m.eci,
      m.eciCiLow,
      m.eciCiHigh,
      m.inputPricePer1M,
      m.outputPricePer1M,
      m.blendedPricePer1M,
      m.priceSource,
      m.contextLength,
      m.hasFreeTier,
      ...benchmarks.map((b) => m.benchmarks[b.id] ?? null),
    ]
      .map(escape)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'llm_monitor_dataset.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
