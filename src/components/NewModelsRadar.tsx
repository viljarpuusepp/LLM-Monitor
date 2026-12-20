import React, { useMemo, useState } from 'react';
import type { BenchmarkDef, ModelRecord, OpenRouterRecentModel } from '../types/llm';
import { type Lang, pick } from '../i18n/lang';
import {
  downloadModelsCsv,
  formatContext,
  formatDateFull,
  formatPrice,
} from '../utils/format';
import { DownloadIcon, SearchIcon } from './Icons';

interface NewModelsRadarProps {
  lang: Lang;
  models: ModelRecord[];
  recentReleases: OpenRouterRecentModel[];
  benchmarks: BenchmarkDef[];
  onSelectModel: (id: string) => void;
}

export const NewModelsRadar: React.FC<NewModelsRadarProps> = ({
  lang,
  models,
  recentReleases,
  benchmarks,
  onSelectModel,
}) => {
  const [activeTab, setActiveTab] = useState<'recent' | 'catalog'>('recent');
  const [query, setQuery] = useState('');

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return models.slice(0, 60);
    return models.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.organization.toLowerCase().includes(q) ||
        m.country.toLowerCase().includes(q) ||
        m.weightType.toLowerCase().includes(q)
    );
  }, [models, query]);

  const filteredRecent = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recentReleases;
    return recentReleases.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.provider.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
    );
  }, [recentReleases, query]);

  return (
    <section className="editorial-section" id="radar-section" aria-labelledby="radar-heading">
      <div className="eyebrow">
        {pick(lang, 'Fig. 5 / Live Model Feed & Catalog', 'Joonis 5 / Uute mudelite radar & kataloog')}
      </div>
      <h2 id="radar-heading" className="h2-title" style={{ marginTop: 6 }}>
        {pick(lang, 'New releases radar and searchable benchmark catalog', 'Uute mudelite radar ja otsitav kataloog')}
      </h2>
      <p className="section-subtitle">
        {pick(
          lang,
          'Models newly published on OpenRouter appear immediately with live prices and context sizes, even before independent Epoch AI evaluations are complete.',
          'OpenRouterisse lisandunud uued mudelid ilmuvad siia kohe live-hinna ja kontekstiaknaga, ka enne sõltumatute ECI testide valmimist.'
        )}
      </p>

      <div className="tab-bar">
        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'recent'}
            className={`seg-btn ${activeTab === 'recent' ? 'active' : ''}`}
            onClick={() => setActiveTab('recent')}
          >
            {pick(lang, `New Releases Feed (${recentReleases.length})`, `Uued mudelid (${recentReleases.length})`)}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'catalog'}
            className={`seg-btn ${activeTab === 'catalog' ? 'active' : ''}`}
            onClick={() => setActiveTab('catalog')}
          >
            {pick(lang, `Full Benchmarked Catalog (${models.length})`, `Kõik testitud (${models.length})`)}
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div className="search-box">
            <span className="search-icon-pos">
              <SearchIcon size={14} />
            </span>
            <input
              type="search"
              placeholder={
                activeTab === 'recent'
                  ? pick(lang, 'Filter recent releases…', 'Filtreeri uusi mudeleid…')
                  : pick(lang, 'Search model, lab, country…', 'Otsi mudelit, laborit, riiki…')
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn"
            onClick={() => downloadModelsCsv(models, benchmarks)}
          >
            <DownloadIcon size={13} />
            <span>{pick(lang, 'Export CSV', 'Ekspordi CSV')}</span>
          </button>
        </div>
      </div>

      <div className="figure-plate-flush">
        {activeTab === 'recent' ? (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Model Name</th>
                  <th>Provider</th>
                  <th>Listed Date</th>
                  <th>Weights</th>
                  <th>Status</th>
                  <th className="num">Input / 1M</th>
                  <th className="num">Output / 1M</th>
                  <th className="num">Blended 3:1</th>
                  <th className="num">Context</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecent.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong style={{ fontWeight: 600 }}>{r.name}</strong>
                      <div className="mono" style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                        {r.id}
                      </div>
                    </td>
                    <td>{r.provider}</td>
                    <td className="mono" style={{ fontSize: 11.5 }}>
                      {formatDateFull(r.releaseDate)}
                    </td>
                    <td>
                      <span
                        className={`badge ${r.weightType === 'open' ? 'badge-open' : 'badge-closed'}`}
                      >
                        {r.weightType === 'open' ? 'Open' : 'Closed'}
                      </span>
                    </td>
                    <td>
                      {r.matchedEciModel ? (
                        <span className="badge badge-closed">Benchmarked</span>
                      ) : (
                        <span className="badge badge-amber">
                          {r.discoveredLive ? 'New Live · Pending' : 'Awaiting ECI'}
                        </span>
                      )}
                    </td>
                    <td className="num">{formatPrice(r.inputPricePer1M)}</td>
                    <td className="num">{formatPrice(r.outputPricePer1M)}</td>
                    <td className="num">{formatPrice(r.blendedPricePer1M)}</td>
                    <td className="num">{formatContext(r.contextLength)}</td>
                  </tr>
                ))}
                {filteredRecent.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: 24 }}
                    >
                      No recent releases match &ldquo;{query}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Organization</th>
                  <th>Released</th>
                  <th>Weights</th>
                  <th className="num">ECI</th>
                  <th className="num">Blended / 1M</th>
                  <th className="num">Input / Out</th>
                  <th className="num">Context</th>
                  <th className="num">Benchmarks</th>
                </tr>
              </thead>
              <tbody>
                {filteredCatalog.map((m) => (
                  <tr
                    key={m.id}
                    className="clickable"
                    onClick={() => {
                      onSelectModel(m.id);
                      document
                        .getElementById('matrix-section')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    <td>
                      <strong style={{ fontWeight: 600 }}>{m.name}</strong>
                      {m.livePriceUpdated && (
                        <span className="badge badge-amber" style={{ marginLeft: 6 }}>
                          Live price
                        </span>
                      )}
                    </td>
                    <td>{m.organization}</td>
                    <td className="mono" style={{ fontSize: 11.5 }}>
                      {formatDateFull(m.releaseDate)}
                    </td>
                    <td>
                      <span
                        className={`badge ${m.weightType === 'open' ? 'badge-open' : 'badge-closed'}`}
                      >
                        {m.weightType === 'open' ? 'Open' : 'Closed'}
                      </span>
                    </td>
                    <td className="num">{m.eci.toFixed(1)}</td>
                    <td className="num">{formatPrice(m.blendedPricePer1M)}</td>
                    <td className="num" style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                      {formatPrice(m.inputPricePer1M)} / {formatPrice(m.outputPricePer1M)}
                    </td>
                    <td className="num">{formatContext(m.contextLength)}</td>
                    <td className="num">
                      {m.benchmarkCount} / {benchmarks.length}
                    </td>
                  </tr>
                ))}
                {filteredCatalog.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: 24 }}
                    >
                      No benchmarked models match &ldquo;{query}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
