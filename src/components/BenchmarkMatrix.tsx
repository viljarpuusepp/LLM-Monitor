import React, { useMemo, useState } from 'react';
import type {
  BenchmarkDef,
  MatrixCohort,
  MatrixScale,
  ModelRecord,
} from '../types/llm';
import { BLOC_SHORT_CODES, computeParetoFrontier, getRegionBloc } from '../utils/analytics';
import { type Lang, pick } from '../i18n/lang';
import { formatPrice } from '../utils/format';

interface BenchmarkMatrixProps {
  lang: Lang;
  models: ModelRecord[];
  benchmarks: BenchmarkDef[];
  selectedModelId: string | null;
  onSelectModel: (id: string | null) => void;
}

type SortKey = 'eci' | 'price' | 'name' | string;

const RAMP_COLORS = ['#f3f1ec', '#d5e4eb', '#7baac2', '#2e6b8a', '#143a52'];

function cellStyleForRatio(ratio: number): { bg: string; color: string } {
  if (ratio >= 0.85) return { bg: '#143a52', color: '#ffffff' };
  if (ratio >= 0.68) return { bg: '#2e6b8a', color: '#ffffff' };
  if (ratio >= 0.48) return { bg: '#7baac2', color: '#161616' };
  if (ratio >= 0.25) return { bg: '#d5e4eb', color: '#161616' };
  return { bg: '#f3f1ec', color: '#4a463f' };
}

export const BenchmarkMatrix: React.FC<BenchmarkMatrixProps> = ({
  lang,
  models,
  benchmarks,
  selectedModelId,
  onSelectModel,
}) => {
  const [scale, setScale] = useState<MatrixScale>('relative');
  const [cohort, setCohort] = useState<MatrixCohort>('balanced');
  const [sortKey, setSortKey] = useState<SortKey>('eci');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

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
        va = a.benchmarks[sortKey] ?? -1;
        vb = b.benchmarks[sortKey] ?? -1;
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

  const selectedModel = selectedModelId
    ? models.find((m) => m.id === selectedModelId) ?? null
    : null;

  return (
    <section className="editorial-section" id="matrix-section" aria-labelledby="matrix-heading">
      <div className="eyebrow">
        {pick(lang, 'Fig. 3 / Capability Matrix', 'Joonis 3 / Võimekustestide maatriks')}
      </div>
      <h2 id="matrix-heading" className="h2-title" style={{ marginTop: 6 }}>
        {pick(
          lang,
          'Similar overall ECI scores mask sharp specialist trade-offs across domains',
          'Sarnane üldine ECI skoor peidab suuri erinevusi üksiktestide lõikes'
        )}
      </h2>
      <p className="section-subtitle">
        {lang === 'en' ? (
          <>
            Compare models across nine distinct evaluations — including{' '}
            <strong>EKI Mõõdupuu</strong> Estonian language performance (mõõdupuu.eki.ee) — to see
            where cheaper open-weight models keep pace versus where frontier labs still pull ahead.
            Toggle relative scaling to adjust for benchmark difficulty.
          </>
        ) : (
          <>
            Võrdle mudeleid üheksas testis — sh <strong>EKI Mõõdupuu</strong> eesti keele skooris
            (mõõdupuu.eki.ee) — et näha, kus soodsamad avatud mudelid püsivad esirinnaga samal
            tasemel ja kus vahe käriseb. Suhteline skaala korrigeerib testide raskusastet.
          </>
        )}
      </p>

      <div className="controls-bar" role="region" aria-label={pick(lang, 'Benchmark matrix controls', 'Maatriksi filtrid')}>
        <div className="control-group">
          <span className="control-label">{pick(lang, 'Cohort', 'Valim')}</span>
          <div className="segmented">
            {(
              [
                ['balanced', pick(lang, 'Top 20 Mix', 'Top 20')],
                ['superpowers', pick(lang, 'Superpower Leaders', 'Suurriikide tipud')],
                ['pareto', pick(lang, 'Pareto Optimal', 'Pareto parimad')],
                ['open', pick(lang, 'Top Open-Weight', 'Avatud kaalud')],
                ['closed', pick(lang, 'Top Closed-Weight', 'Suletud kaalud')],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`seg-btn ${cohort === val ? 'active' : ''}`}
                onClick={() => setCohort(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="control-label">{pick(lang, 'Scale', 'Skaala')}</span>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${scale === 'relative' ? 'active' : ''}`}
              onClick={() => setScale('relative')}
            >
              {pick(lang, '% of Column Best', '% veeru parimast')}
            </button>
            <button
              type="button"
              className={`seg-btn ${scale === 'raw' ? 'active' : ''}`}
              onClick={() => setScale('raw')}
            >
              {pick(lang, 'Raw Accuracy (%)', 'Toortulemus (%)')}
            </button>
          </div>
        </div>
      </div>

      {selectedModel && (
        <div className="selection-banner">
          <span>
            Highlighted: <strong>{selectedModel.name}</strong> (ECI{' '}
            <span className="mono">{selectedModel.eci.toFixed(1)}</span> ·{' '}
            <span className="mono">{formatPrice(selectedModel.blendedPricePer1M)}</span>/1M ·{' '}
            {selectedModel.weightType === 'open' ? 'Open-weight' : 'Closed-weight'})
          </span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onSelectModel(null)}
          >
            Clear highlight
          </button>
        </div>
      )}

      <div className="figure-plate-flush">
        <div className="matrix-scroll">
          <table className="matrix-table">
            <thead>
              <tr>
                <th
                  className={`col-model ${sortKey === 'name' ? 'sorted' : ''}`}
                  onClick={() => handleSort('name')}
                >
                  Model / Lab
                  {sortKey === 'name' && (
                    <span className="th-sort-ind">{sortDir === 'asc' ? '▲' : '▼'}</span>
                  )}
                  <span className="th-domain">Click row to sync with Fig. 1</span>
                </th>
                <th
                  className={`col-num ${sortKey === 'eci' ? 'sorted' : ''}`}
                  onClick={() => handleSort('eci')}
                >
                  ECI
                  {sortKey === 'eci' && (
                    <span className="th-sort-ind">{sortDir === 'asc' ? '▲' : '▼'}</span>
                  )}
                  <span className="th-domain">Index</span>
                </th>
                <th
                  className={`col-num ${sortKey === 'price' ? 'sorted' : ''}`}
                  onClick={() => handleSort('price')}
                >
                  $/1M
                  {sortKey === 'price' && (
                    <span className="th-sort-ind">{sortDir === 'asc' ? '▲' : '▼'}</span>
                  )}
                  <span className="th-domain">Blended</span>
                </th>
                {benchmarks.map((b) => (
                  <th
                    key={b.id}
                    className={sortKey === b.id ? 'sorted' : ''}
                    onClick={() => handleSort(b.id)}
                    title={`${b.description} (n=${b.coverage} models evaluated)`}
                  >
                    {b.label}
                    {sortKey === b.id && (
                      <span className="th-sort-ind">{sortDir === 'asc' ? '▲' : '▼'}</span>
                    )}
                    <span className="th-domain">{b.domain}</span>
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
                    className={isSelected ? 'selected-row' : undefined}
                    onClick={() => onSelectModel(isSelected ? null : m.id)}
                  >
                    <td className="cell-model">
                      <div className="model-name-row">
                        <span className="model-primary">{m.name}</span>
                        <span
                          className={`badge ${m.weightType === 'open' ? 'badge-open' : 'badge-closed'}`}
                        >
                          {m.weightType === 'open' ? 'Open' : 'Closed'}
                        </span>
                      </div>
                      <div className="model-org">
                        <span className="mono" style={{ fontSize: 10, fontWeight: 600 }}>
                          {BLOC_SHORT_CODES[getRegionBloc(m)]}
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
                              title={`${m.name} has not been evaluated on ${b.label} (missing ≠ 0%)`}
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
                            title={`${m.name} · ${b.label}: ${val.toFixed(1)}% raw (${Math.round((val / colBest) * 100)}% of cohort best ${colBest.toFixed(1)}%)`}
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
          <span className="mono" style={{ fontSize: 10.5 }}>
            {pick(lang, 'Low', 'Madal')}
          </span>
          <span className="ramp-bar" aria-hidden="true">
            {RAMP_COLORS.map((hex) => (
              <span key={hex} className="ramp-step" style={{ backgroundColor: hex }} />
            ))}
          </span>
          <span className="mono" style={{ fontSize: 10.5 }}>
            {pick(lang, 'High', 'Kõrge')}
          </span>
        </div>

        <div className="legend-strip" style={{ marginTop: 0, paddingBottom: 0, borderBottom: 'none' }}>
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
                border: '1.5px solid #161616',
                background: '#143a52',
              }}
            />
            {pick(lang, 'Cohort column leader', 'Veeru liider')}
          </span>
        </div>
      </div>
    </section>
  );
};
