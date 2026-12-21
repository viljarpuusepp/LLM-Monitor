import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  BenchmarkDef,
  MatrixCohort,
  MatrixScale,
  ModelRecord,
} from '../types/llm';
import { computeParetoFrontier, getBlocShortCode, getRegionBloc } from '../utils/analytics';
import { type Lang, pick } from '../i18n/lang';
import { formatPrice, scrollToSection } from '../utils/format';

const MATRIX_STORAGE_KEY = 'frontierlens_matrix_state';

function readMatrixPref<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const raw = window.sessionStorage.getItem(MATRIX_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, string>;
    const val = parsed[key] as T;
    return allowed.includes(val) ? val : fallback;
  } catch {
    return fallback;
  }
}

interface BenchmarkMatrixProps {
  lang: Lang;
  models: ModelRecord[];
  benchmarks: BenchmarkDef[];
  selectedModelId: string | null;
  onSelectModel: (id: string | null) => void;
  cohortSync?: { cohort: MatrixCohort; nonce: number } | null;
}

type SortKey = 'eci' | 'price' | 'name' | string;

const RAMP_COLORS = ['#f2f4f7', '#d4e4f7', '#7aaee8', '#1a63b8', '#0b356b'];

const BENCHMARK_DESCRIPTIONS_ET: Record<string, string> = {
  gpqa_diamond:
    'Kraadiõppe taseme bioloogia-, füüsika- ja keemiaküsimused, mille on koostanud erialaeksperdid.',
  otis_aime:
    'Olümpiaaditaseme võistlusmatemaatika ülesanded AIME eksami formaadis.',
  frontiermath_1_3:
    'Privaatsed, lekkevastased uurimistaseme matemaatikaülesanded (tasemed 1–3).',
  frontiermath_t4:
    'Kõige raskem privaatne FrontierMath tase, mis nõuab mitmesammulist matemaatilist loovust.',
  apex_agents:
    'Pika horisondiga mitmesammulised agentide töövood tööriistade ja professionaalsete ülesannete vahel.',
  simpleqa_verified:
    'Lühikeste faktiküsimuste test, mis mõõdab tõepärasust ja hallutsinatsioonikindlust.',
  arc_agi_2:
    'Uudsed visuaal-sümboolsed arutlusmõistatused, mida ei saa meeldejätmisega lahendada.',
  simplebench:
    'Kavalad igapäevased ruumilise, ajalise, sotsiaalse ja keelelise mõtlemise ülesanded.',
  eki_et:
    'Eesti Keele Instituudi (EKI) koondindeks 7 eesti keele testi põhjal (grammatika, terminoloogia, idioomid, faktid, hallutsinatsioonid, propaganda).',
};

function localizeBenchmarkDesc(b: BenchmarkDef, lang: Lang): string {
  if (lang === 'et' && BENCHMARK_DESCRIPTIONS_ET[b.id]) {
    return BENCHMARK_DESCRIPTIONS_ET[b.id];
  }
  return b.description;
}

function localizeDomain(domain: string, lang: Lang): string {
  if (lang === 'en') return domain;
  const d = domain.toLowerCase();
  if (d.includes('math')) return 'Matemaatika';
  if (d.includes('cod') || d.includes('software')) return 'Kood';
  if (d.includes('scien') || d.includes('ph.d') || d.includes('phd')) return 'Teadus';
  if (d.includes('agent')) return 'Agendid';
  if (d.includes('reason')) return 'Arutlus';
  if (d.includes('estonian') || d.includes('eki')) return 'Eesti keel';
  if (d.includes('fact')) return 'Faktitäpsus';
  if (d.includes('logic')) return 'Loogika';
  if (d.includes('general') || d.includes('know')) return 'Üldteadm.';
  if (d.includes('spatial') || d.includes('common')) return 'Loogika';
  return domain;
}

function cellStyleForRatio(ratio: number): { bg: string; color: string } {
  if (ratio >= 0.85) return { bg: '#0b356b', color: '#ffffff' };
  if (ratio >= 0.68) return { bg: '#1a63b8', color: '#ffffff' };
  if (ratio >= 0.48) return { bg: '#7aaee8', color: '#111214' };
  if (ratio >= 0.25) return { bg: '#d4e4f7', color: '#111214' };
  return { bg: '#f2f4f7', color: '#3d4248' };
}

export const BenchmarkMatrix: React.FC<BenchmarkMatrixProps> = ({
  lang,
  models,
  benchmarks,
  selectedModelId,
  onSelectModel,
  cohortSync,
}) => {
  const [scale, setScale] = useState<MatrixScale>(() =>
    readMatrixPref('scale', ['relative', 'raw'] as const, 'relative')
  );
  const [cohort, setCohort] = useState<MatrixCohort>(() =>
    readMatrixPref(
      'cohort',
      ['balanced', 'superpowers', 'pareto', 'open', 'closed'] as const,
      'balanced'
    )
  );
  const [sortKey, setSortKey] = useState<SortKey>(() => {
    try {
      const raw = window.sessionStorage.getItem(MATRIX_STORAGE_KEY);
      if (!raw) return 'eci';
      const candidate = (JSON.parse(raw) as Record<string, string>).sortKey;
      const allowed = ['eci', 'price', 'name', ...benchmarks.map((b) => b.id)];
      return candidate && allowed.includes(candidate) ? candidate : 'eci';
    } catch {
      return 'eci';
    }
  });
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(() =>
    readMatrixPref('sortDir', ['asc', 'desc'] as const, 'desc')
  );
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const selectedRowRef = useRef<HTMLTableRowElement | null>(null);

  useEffect(() => {
    if (!cohortSync) return;
    setCohort(cohortSync.cohort);
  }, [cohortSync]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        MATRIX_STORAGE_KEY,
        JSON.stringify({ scale, cohort, sortKey, sortDir })
      );
    } catch {
      // Ignore storage errors
    }
  }, [scale, cohort, sortKey, sortDir]);

  const paretoIds = useMemo(
    () => new Set(computeParetoFrontier(models, 'blended').map((m) => m.id)),
    [models]
  );

  const cohortModels = useMemo(() => {
    const withBench = models.filter((m) => m.benchmarkCount >= 3);
    let list: ModelRecord[];
    if (cohort === 'pareto') {
      list = models.filter((m) => paretoIds.has(m.id));
    } else if (cohort === 'superpowers') {
      const topUs = withBench.filter((m) => getRegionBloc(m) === 'USA').slice(0, 7);
      const topCn = withBench.filter((m) => getRegionBloc(m) === 'China').slice(0, 7);
      const topEu = withBench.filter((m) => getRegionBloc(m) === 'EU / Europe').slice(0, 6);
      list = [...topUs, ...topCn, ...topEu];
    } else if (cohort === 'open') {
      list = withBench.filter((m) => m.weightType === 'open').slice(0, 18);
    } else if (cohort === 'closed') {
      list = withBench.filter((m) => m.weightType === 'closed').slice(0, 18);
    } else {
      const topClosed = withBench.filter((m) => m.weightType === 'closed').slice(0, 12);
      const topOpen = withBench.filter((m) => m.weightType === 'open').slice(0, 8);
      list = [...topClosed, ...topOpen];
    }

    if (selectedModelId && !list.some((m) => m.id === selectedModelId)) {
      const sel = models.find((m) => m.id === selectedModelId);
      if (sel) list = [sel, ...list];
    }
    return list;
  }, [models, cohort, paretoIds, selectedModelId]);

  const columnMax = useMemo(() => {
    const maxMap: Record<string, number> = {};
    for (const b of benchmarks) {
      const vals = cohortModels
        .map((m) => m.benchmarks[b.id])
        .filter((v): v is number => v !== null && v !== undefined);
      maxMap[b.id] = vals.length > 0 ? Math.max(...vals) : 100;
    }
    return maxMap;
  }, [benchmarks, cohortModels]);

  const sortedModels = useMemo(() => {
    const copy = [...cohortModels];
    copy.sort((a, b) => {
      let va: number | string = -Infinity;
      let vb: number | string = -Infinity;
      if (sortKey === 'name') {
        va = a.name.toLowerCase();
        vb = b.name.toLowerCase();
        return sortDir === 'asc'
          ? String(va).localeCompare(String(vb))
          : String(vb).localeCompare(String(va));
      } else if (sortKey === 'eci') {
        va = a.eci;
        vb = b.eci;
      } else if (sortKey === 'price') {
        va = a.blendedPricePer1M ?? (sortDir === 'asc' ? Infinity : -Infinity);
        vb = b.blendedPricePer1M ?? (sortDir === 'asc' ? Infinity : -Infinity);
      } else {
        // Always push missing (null) evaluations to the bottom in both asc and desc sorts
        va = a.benchmarks[sortKey] ?? (sortDir === 'asc' ? Infinity : -Infinity);
        vb = b.benchmarks[sortKey] ?? (sortDir === 'asc' ? Infinity : -Infinity);
      }
      return sortDir === 'asc' ? Number(va) - Number(vb) : Number(vb) - Number(va);
    });
    return copy;
  }, [cohortModels, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'price' || key === 'name' ? 'asc' : 'desc');
    }
  };

  const ariaSortFor = (key: SortKey): 'ascending' | 'descending' | 'none' =>
    sortKey === key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none';

  // F7: Scroll ONLY the internal .matrix-scroll container to keep highlighted row visible
  useEffect(() => {
    if (!selectedModelId) return;
    const container = scrollContainerRef.current;
    const row = selectedRowRef.current;
    if (!container || !row) return;
    const stickyHeaderHeight = container.querySelector('thead')?.getBoundingClientRect().height ?? 56;
    const cRect = container.getBoundingClientRect();
    const rRect = row.getBoundingClientRect();
    if (rRect.top < cRect.top + stickyHeaderHeight) {
      container.scrollTop -= cRect.top + stickyHeaderHeight - rRect.top + 8;
    } else if (rRect.bottom > cRect.bottom) {
      container.scrollTop += rRect.bottom - cRect.bottom + 8;
    }
  }, [selectedModelId, sortedModels]);

  const selectedModel = selectedModelId
    ? models.find((m) => m.id === selectedModelId) ?? null
    : null;

  return (
    <section className="editorial-section" id="matrix-section" aria-labelledby="matrix-heading">
      <div className="section-head-row">
        <span className="gate-code-tag">03</span>
        <h2 id="matrix-heading" className="h2-title">
          {pick(
            lang,
            'Similar overall ECI scores mask sharp specialist trade-offs across domains',
            'Sarnane üldine ECI skoor peidab suuri erinevusi üksiktestide lõikes'
          )}
        </h2>
      </div>
      <p className="section-subtitle">
        {lang === 'en' ? (
          <>
            Compare models across nine distinct evaluations — including{' '}
            <strong>EKI Mõõdupuu</strong> Estonian language performance (mõõdupuu.eki.ee) — to see
            where cheaper open-weight models keep pace versus where frontier labs still pull ahead.
          </>
        ) : (
          <>
            Võrdle mudeleid üheksas testis — sh <strong>EKI Mõõdupuu</strong> eesti keele skooris
            (mõõdupuu.eki.ee) — et näha, kus soodsamad avatud mudelid püsivad esirinnaga samal
            tasemel ja kus vahe käriseb.
          </>
        )}
      </p>

      <div
        className="controls-bar"
        role="region"
        aria-label={pick(lang, 'Benchmark matrix controls', 'Maatriksi filtrid')}
      >
        <div className="control-group">
          <span className="control-label">{pick(lang, 'Cohort', 'Valim')}</span>
          <div
            className="segmented"
            role="group"
            aria-label={pick(lang, 'Model cohort selection', 'Mudelite valim')}
          >
            {(
              [
                ['balanced', pick(lang, 'Top 20 Mix', 'Top 20')],
                ['superpowers', pick(lang, 'Superpower Leaders', 'Suurriikide tipud')],
                ['pareto', pick(lang, 'Pareto Optimal', 'Pareto parimad')],
                ['open', pick(lang, 'Open-Weight', 'Avatud kaalud')],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`seg-btn ${cohort === val ? 'active' : ''}`}
                aria-pressed={cohort === val}
                onClick={() => setCohort(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Scale', 'Skaala')}</span>
          <div
            className="segmented"
            role="group"
            aria-label={pick(lang, 'Score normalization scale', 'Tulemuste skaala')}
          >
            <button
              type="button"
              className={`seg-btn ${scale === 'relative' ? 'active' : ''}`}
              aria-pressed={scale === 'relative'}
              onClick={() => setScale('relative')}
            >
              {pick(lang, '% of Column Best', '% veeru parimast')}
            </button>
            <button
              type="button"
              className={`seg-btn ${scale === 'raw' ? 'active' : ''}`}
              aria-pressed={scale === 'raw'}
              onClick={() => setScale('raw')}
            >
              {pick(lang, 'Raw Accuracy (%)', 'Toortulemus (%)')}
            </button>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            aria-expanded={glossaryOpen}
            aria-controls="matrix-glossary-panel"
            onClick={() => setGlossaryOpen((prev) => !prev)}
          >
            {pick(
              lang,
              `Glossary (${benchmarks.length}) ${glossaryOpen ? '▴' : '▾'}`,
              `Sõnastik (${benchmarks.length}) ${glossaryOpen ? '▴' : '▾'}`
            )}
          </button>
        </div>
      </div>

      {glossaryOpen && (
        <div id="matrix-glossary-panel" className="glossary-panel-top">
          <div className="glossary-grid" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
            {benchmarks.map((b) => (
              <div key={b.id} className="glossary-item">
                <strong>{b.label}</strong>{' '}
                <span className="mono" style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                  ({localizeDomain(b.domain, lang)} · n={b.coverage})
                </span>
                <div>{localizeBenchmarkDesc(b, lang)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedModel && (
        <div className="selection-banner" role="status" aria-live="polite">
          <div className="selection-banner-top">
            <span>
              {pick(lang, 'Highlighted:', 'Esile tõstetud:')} <strong>{selectedModel.name}</strong>{' '}
              (ECI <span className="mono">{selectedModel.eci.toFixed(1)}</span> ·{' '}
              <span className="mono">{formatPrice(selectedModel.blendedPricePer1M)}</span>/1M ·{' '}
              {selectedModel.weightType === 'open'
                ? pick(lang, 'Open-weight', 'Avatud kaalud')
                : pick(lang, 'Closed-weight', 'Suletud kaalud')}
              )
            </span>
            <span style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => scrollToSection('pareto-section')}
              >
                {pick(lang, 'Jump to 01 Pareto ↑', 'Hüppa 01 Paretole ↑')}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onSelectModel(null)}
              >
                {pick(lang, 'Clear (Esc)', 'Eemalda (Esc)')}
              </button>
            </span>
          </div>
          {/* Raw scores readout accessible without hover title tooltips (F8) */}
          <div className="selection-raw-scores mono">
            {benchmarks.map((b) => {
              const raw = selectedModel.benchmarks[b.id];
              return (
                <span key={b.id} className="raw-score-chip">
                  {b.label}: <strong>{raw !== null && raw !== undefined ? `${raw.toFixed(1)}%` : '—'}</strong>
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className="mobile-scroll-cue" aria-hidden="true">
        {pick(lang, '← Swipe table horizontally →', '← Keri tabelit horisontaalselt →')}
      </div>

      <div className="figure-plate-flush">
        <div className="matrix-scroll" ref={scrollContainerRef}>
          <table className="matrix-table">
            <thead>
              <tr>
                <th
                  className={`col-model ${sortKey === 'name' ? 'sorted' : ''}`}
                  aria-sort={ariaSortFor('name')}
                >
                  <button
                    type="button"
                    className="th-sort-btn"
                    onClick={() => handleSort('name')}
                  >
                    {pick(lang, 'Model / Lab', 'Mudel / Labor')}
                    {sortKey === 'name' && (
                      <span className="th-sort-ind" aria-hidden="true">
                        {sortDir === 'asc' ? '▲' : '▼'}
                      </span>
                    )}
                    <span className="th-domain">
                      {pick(lang, 'Click model to sync 01 Pareto', 'Klõpsa 01 Pareto sünk.')}
                    </span>
                  </button>
                </th>
                <th
                  className={`col-num ${sortKey === 'eci' ? 'sorted' : ''}`}
                  aria-sort={ariaSortFor('eci')}
                >
                  <button
                    type="button"
                    className="th-sort-btn"
                    onClick={() => handleSort('eci')}
                  >
                    ECI
                    {sortKey === 'eci' && (
                      <span className="th-sort-ind" aria-hidden="true">
                        {sortDir === 'asc' ? '▲' : '▼'}
                      </span>
                    )}
                    <span className="th-domain">{pick(lang, 'Index', 'Indeks')}</span>
                  </button>
                </th>
                <th
                  className={`col-num ${sortKey === 'price' ? 'sorted' : ''}`}
                  aria-sort={ariaSortFor('price')}
                >
                  <button
                    type="button"
                    className="th-sort-btn"
                    onClick={() => handleSort('price')}
                  >
                    $/1M
                    {sortKey === 'price' && (
                      <span className="th-sort-ind" aria-hidden="true">
                        {sortDir === 'asc' ? '▲' : '▼'}
                      </span>
                    )}
                    <span className="th-domain">{pick(lang, 'Blended', 'Segahind')}</span>
                  </button>
                </th>
                {benchmarks.map((b) => (
                  <th
                    key={b.id}
                    className={sortKey === b.id ? 'sorted' : ''}
                    aria-sort={ariaSortFor(b.id)}
                    title={`${localizeBenchmarkDesc(b, lang)} (n=${b.coverage})`}
                  >
                    <button
                      type="button"
                      className="th-sort-btn"
                      onClick={() => handleSort(b.id)}
                    >
                      {b.label}
                      {sortKey === b.id && (
                        <span className="th-sort-ind" aria-hidden="true">
                          {sortDir === 'asc' ? '▲' : '▼'}
                        </span>
                      )}
                      <span className="th-domain">{localizeDomain(b.domain, lang)}</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedModels.map((m) => {
                const isSelected = m.id === selectedModelId;
                return (
                  <tr
                    key={m.id}
                    ref={isSelected ? selectedRowRef : undefined}
                    className={isSelected ? 'selected-row' : undefined}
                    onClick={() => onSelectModel(isSelected ? null : m.id)}
                  >
                    <td className="cell-model">
                      <div className="model-name-row">
                        <button
                          type="button"
                          className="model-select-btn model-primary"
                          aria-pressed={isSelected}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectModel(isSelected ? null : m.id);
                          }}
                        >
                          {m.name}
                        </button>
                        <span
                          className={`badge ${m.weightType === 'open' ? 'badge-open' : 'badge-closed'}`}
                        >
                          {m.weightType === 'open'
                            ? pick(lang, 'Open', 'Avatud')
                            : pick(lang, 'Closed', 'Suletud')}
                        </span>
                      </div>
                      <div className="model-org">
                        <span className="mono" style={{ fontSize: 11, fontWeight: 600 }}>
                          {getBlocShortCode(getRegionBloc(m), lang)}
                        </span>{' '}
                        · {m.organization}
                        {paretoIds.has(m.id) ? ' · ★ Pareto' : ''}
                      </div>
                    </td>
                    <td className="cell-meta">{m.eci.toFixed(1)}</td>
                    <td className="cell-meta">{formatPrice(m.blendedPricePer1M)}</td>
                    {benchmarks.map((b) => {
                      const val = m.benchmarks[b.id];
                      if (val === null || val === undefined) {
                        return (
                          <td key={b.id} className="cell-score">
                            <div
                              className="heat-box missing"
                              title={pick(
                                lang,
                                `${m.name} has not been evaluated on ${b.label} (missing ≠ 0%)`,
                                `${m.name} ei ole testis ${b.label} hinnatud (puudub ≠ 0%)`
                              )}
                            >
                              —
                            </div>
                          </td>
                        );
                      }
                      const colBest = columnMax[b.id] || 100;
                      const ratio =
                        scale === 'relative' ? (colBest > 0 ? val / colBest : 0) : val / 100;
                      const { bg, color } = cellStyleForRatio(ratio);
                      const isLeader = Math.abs(val - colBest) < 0.05;
                      const displayVal =
                        scale === 'relative'
                          ? `${Math.round(ratio * 100)}%`
                          : `${val.toFixed(0)}%`;

                      return (
                        <td key={b.id} className="cell-score">
                          <div
                            className={`heat-box ${isLeader ? 'leader-cell' : ''}`}
                            style={{ backgroundColor: bg, color }}
                            title={pick(
                              lang,
                              `${m.name} · ${b.label}: ${val.toFixed(1)}% raw (${Math.round((val / colBest) * 100)}% of cohort best ${colBest.toFixed(1)}%)`,
                              `${m.name} · ${b.label}: ${val.toFixed(1)}% toortulemus (${Math.round((val / colBest) * 100)}% valimi parimast ${colBest.toFixed(1)}%)`
                            )}
                          >
                            {displayVal}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="matrix-legend-row">
        <div className="ramp-legend">
          <span>
            {scale === 'relative'
              ? pick(lang, 'Share of column leader:', 'Osakaal veeru parimast:')
              : pick(lang, 'Raw accuracy:', 'Toortulemus:')}
          </span>
          <span className="mono" style={{ fontSize: 11 }}>
            {pick(lang, 'Low', 'Madal')}
          </span>
          <span className="ramp-bar" aria-hidden="true">
            {RAMP_COLORS.map((hex) => (
              <span key={hex} className="ramp-step" style={{ backgroundColor: hex }} />
            ))}
          </span>
          <span className="mono" style={{ fontSize: 11 }}>
            {pick(lang, 'High', 'Kõrge')}
          </span>
        </div>

        <div
          className="legend-strip"
          style={{ marginTop: 0, paddingBottom: 0, borderBottom: 'none' }}
        >
          <span className="legend-item">
            <span className="legend-hatch" />
            {pick(lang, 'Not evaluated (≠ 0%)', 'Hindamata (≠ 0%)')}
          </span>
          <span className="legend-item">
            <span
              style={{
                display: 'inline-block',
                width: 14,
                height: 12,
                borderRadius: 1,
                border: '2px solid #111214',
                background: '#0b356b',
              }}
            />
            {pick(lang, 'Cohort column leader', 'Veeru liider')}
          </span>
          {cohort === 'balanced' && (
            <span className="legend-item" style={{ color: 'var(--ink-secondary)' }}>
              {pick(lang, 'Top 20 Mix = 12 closed + 8 open', 'Top 20 = 12 suletud + 8 avatud')}
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
