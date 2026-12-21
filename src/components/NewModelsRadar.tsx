import React, { useEffect, useMemo, useState } from 'react';
import type { BenchmarkDef, ModelRecord, OpenRouterRecentModel } from '../types/llm';
import { type Lang, pick } from '../i18n/lang';
import {
  downloadModelsCsv,
  formatContext,
  formatDateFull,
  formatPrice,
  scrollToSection,
} from '../utils/format';
import { DownloadIcon, SearchIcon } from './Icons';

const RADAR_STORAGE_KEY = 'frontierlens_radar_state';

function normModelName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

// Localized Estonian & English country/bloc aliases for search (F9)
function matchesCountryOrBlocAlias(country: string, q: string): boolean {
  const c = country.toLowerCase();
  if (c.includes(q)) return true;
  const aliases: Array<{ match: string[]; terms: string[] }> = [
    { match: ['china', 'hong kong'], terms: ['hiina', 'china', 'cn'] },
    { match: ['united states', 'usa'], terms: ['usa', 'ameerika', 'ühendriigid', 'us'] },
    { match: ['france'], terms: ['prantsusmaa', 'france', 'euroopa', 'europe', 'el', 'eu'] },
    { match: ['united kingdom', 'uk'], terms: ['suurbritannia', 'uk', 'briti', 'euroopa', 'europe', 'el', 'eu'] },
    { match: ['germany'], terms: ['saksamaa', 'germany', 'euroopa', 'europe', 'el', 'eu'] },
    { match: ['netherlands', 'sweden', 'finland', 'estonia', 'spain', 'italy', 'poland', 'switzerland', 'denmark', 'norway', 'austria', 'belgium', 'ireland'], terms: ['euroopa', 'europe', 'el', 'eu'] },
    { match: ['united arab emirates', 'uae'], terms: ['aüe', 'uae', 'emiraadid'] },
    { match: ['russia'], terms: ['venemaa', 'russia', 'ru'] },
    { match: ['india'], terms: ['india', 'in'] },
  ];
  return aliases.some(
    (entry) =>
      entry.match.some((m) => c.includes(m)) &&
      entry.terms.some((t) => t === q || (q.length >= 3 && t.startsWith(q)))
  );
}

interface NewModelsRadarProps {
  lang: Lang;
  models: ModelRecord[];
  recentReleases: OpenRouterRecentModel[];
  benchmarks: BenchmarkDef[];
  onSelectModel: (id: string) => void;
}

type RecentSortKey = 'name' | 'date' | 'input' | 'output' | 'blended' | 'context';
type CatalogSortKey = 'name' | 'date' | 'eci' | 'blended' | 'context' | 'benchmarks';

export const NewModelsRadar: React.FC<NewModelsRadarProps> = ({
  lang,
  models,
  recentReleases,
  benchmarks,
  onSelectModel,
}) => {
  const [activeTab, setActiveTab] = useState<'recent' | 'catalog'>(() => {
    try {
      const raw = window.sessionStorage.getItem(RADAR_STORAGE_KEY);
      if (!raw) return 'recent';
      return (JSON.parse(raw) as { tab?: string }).tab === 'catalog' ? 'catalog' : 'recent';
    } catch {
      return 'recent';
    }
  });
  const [query, setQuery] = useState(() => {
    try {
      const raw = window.sessionStorage.getItem(RADAR_STORAGE_KEY);
      if (!raw) return '';
      return (JSON.parse(raw) as { query?: string }).query || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        RADAR_STORAGE_KEY,
        JSON.stringify({ tab: activeTab, query })
      );
    } catch {
      // Ignore storage errors
    }
  }, [activeTab, query]);
  const [showAllCatalog, setShowAllCatalog] = useState(false);
  const [csvFeedback, setCsvFeedback] = useState(false);

  const [recentSortKey, setRecentSortKey] = useState<RecentSortKey>('date');
  const [recentSortDir, setRecentSortDir] = useState<'asc' | 'desc'>('desc');
  const [catalogSortKey, setCatalogSortKey] = useState<CatalogSortKey>('eci');
  const [catalogSortDir, setCatalogSortDir] = useState<'asc' | 'desc'>('desc');

  const matchesWeightAlias = (weightType: 'open' | 'closed', q: string) => {
    if (weightType === 'open') {
      return 'open'.includes(q) || 'avatud'.includes(q);
    }
    return 'closed'.includes(q) || 'suletud'.includes(q);
  };

  const filteredCatalogAll = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = !q
      ? models
      : models.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.organization.toLowerCase().includes(q) ||
            matchesCountryOrBlocAlias(m.country, q) ||
            matchesWeightAlias(m.weightType, q)
        );
    const copy = [...base];
    copy.sort((a, b) => {
      if (catalogSortKey === 'name') {
        return catalogSortDir === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      }
      if (catalogSortKey === 'date') {
        const da = a.releaseDate ?? '';
        const db = b.releaseDate ?? '';
        return catalogSortDir === 'asc' ? da.localeCompare(db) : db.localeCompare(da);
      }
      let va = 0;
      let vb = 0;
      if (catalogSortKey === 'eci') {
        va = a.eci;
        vb = b.eci;
      } else if (catalogSortKey === 'blended') {
        va = a.blendedPricePer1M ?? (catalogSortDir === 'asc' ? Infinity : -Infinity);
        vb = b.blendedPricePer1M ?? (catalogSortDir === 'asc' ? Infinity : -Infinity);
      } else if (catalogSortKey === 'context') {
        va = a.contextLength ?? (catalogSortDir === 'asc' ? Infinity : -Infinity);
        vb = b.contextLength ?? (catalogSortDir === 'asc' ? Infinity : -Infinity);
      } else {
        va = a.benchmarkCount;
        vb = b.benchmarkCount;
      }
      return catalogSortDir === 'asc' ? va - vb : vb - va;
    });
    return copy;
  }, [models, query, catalogSortKey, catalogSortDir]);

  const visibleCatalog = useMemo(() => {
    if (query.trim() || showAllCatalog) return filteredCatalogAll;
    return filteredCatalogAll.slice(0, 60);
  }, [filteredCatalogAll, query, showAllCatalog]);

  const filteredRecent = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = !q
      ? recentReleases
      : recentReleases.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.provider.toLowerCase().includes(q) ||
            r.id.toLowerCase().includes(q) ||
            matchesWeightAlias(r.weightType, q)
        );
    const copy = [...base];
    copy.sort((a, b) => {
      if (recentSortKey === 'name') {
        return recentSortDir === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      }
      if (recentSortKey === 'date') {
        const da = a.releaseDate ?? '';
        const db = b.releaseDate ?? '';
        return recentSortDir === 'asc' ? da.localeCompare(db) : db.localeCompare(da);
      }
      let va = 0;
      let vb = 0;
      if (recentSortKey === 'input') {
        va = a.inputPricePer1M ?? (recentSortDir === 'asc' ? Infinity : -Infinity);
        vb = b.inputPricePer1M ?? (recentSortDir === 'asc' ? Infinity : -Infinity);
      } else if (recentSortKey === 'output') {
        va = a.outputPricePer1M ?? (recentSortDir === 'asc' ? Infinity : -Infinity);
        vb = b.outputPricePer1M ?? (recentSortDir === 'asc' ? Infinity : -Infinity);
      } else if (recentSortKey === 'blended') {
        va = a.blendedPricePer1M ?? (recentSortDir === 'asc' ? Infinity : -Infinity);
        vb = b.blendedPricePer1M ?? (recentSortDir === 'asc' ? Infinity : -Infinity);
      } else {
        va = a.contextLength ?? (recentSortDir === 'asc' ? Infinity : -Infinity);
        vb = b.contextLength ?? (recentSortDir === 'asc' ? Infinity : -Infinity);
      }
      return recentSortDir === 'asc' ? va - vb : vb - va;
    });
    return copy;
  }, [recentReleases, query, recentSortKey, recentSortDir]);

  // Strict matching avoids linking a short base name to the wrong variant (F14)
  const findMatchedModelId = (r: OpenRouterRecentModel): string | null => {
    if (!r.matchedEciModel) return null;
    const byOrId = models.find((m) => m.openRouterId && m.openRouterId === r.id);
    if (byOrId) return byOrId.id;
    const byId = models.find((m) => m.id === r.id);
    if (byId) return byId.id;
    const rNorm = normModelName(r.name);
    const byExact = models.find((m) => normModelName(m.name) === rNorm);
    return byExact ? byExact.id : null;
  };

  const toggleRecentSort = (key: RecentSortKey) => {
    if (recentSortKey === key) {
      setRecentSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setRecentSortKey(key);
      setRecentSortDir(key === 'name' || key === 'input' || key === 'output' || key === 'blended' ? 'asc' : 'desc');
    }
  };

  const toggleCatalogSort = (key: CatalogSortKey) => {
    if (catalogSortKey === key) {
      setCatalogSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setCatalogSortKey(key);
      setCatalogSortDir(key === 'name' || key === 'blended' ? 'asc' : 'desc');
    }
  };

  const handleExport = () => {
    downloadModelsCsv(models, benchmarks);
    setCsvFeedback(true);
    window.setTimeout(() => setCsvFeedback(false), 2500);
  };

  const sortArrow = (active: boolean, dir: 'asc' | 'desc') =>
    active ? (
      <span aria-hidden="true" style={{ color: 'var(--sign-yellow)' }}>
        {dir === 'asc' ? '▲' : '▼'}
      </span>
    ) : null;

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (
      e.key === 'ArrowRight' ||
      e.key === 'ArrowLeft' ||
      e.key === 'Home' ||
      e.key === 'End'
    ) {
      e.preventDefault();
      const nextTab =
        e.key === 'Home'
          ? 'recent'
          : e.key === 'End'
            ? 'catalog'
            : activeTab === 'recent'
              ? 'catalog'
              : 'recent';
      setActiveTab(nextTab);
      window.setTimeout(() => {
        document.getElementById(`tab-${nextTab}`)?.focus();
      }, 0);
    }
  };

  return (
    <section className="editorial-section" id="radar-section" aria-labelledby="radar-heading">
      <div className="section-head-row">
        <span className="gate-code-tag">04</span>
        <h2 id="radar-heading" className="h2-title">
          {pick(
            lang,
            'New releases radar and searchable benchmark catalog',
            'Uute mudelite radar ja otsitav kataloog'
          )}
        </h2>
      </div>
      <p className="section-subtitle">
        {pick(
          lang,
          'Models newly published on OpenRouter appear immediately with live prices and context sizes, even before independent Epoch AI evaluations finish.',
          'OpenRouterisse lisandunud uued mudelid ilmuvad siia kohe live-hinna ja kontekstiaknaga, ka enne sõltumatute ECI testide valmimist.'
        )}
      </p>

      <div className="tab-bar">
        <div
          className="segmented"
          role="tablist"
          aria-label={pick(lang, 'Model directory tabs', 'Mudelikataloogi sakid')}
        >
          <button
            type="button"
            role="tab"
            id="tab-recent"
            aria-controls="panel-recent"
            aria-selected={activeTab === 'recent'}
            tabIndex={activeTab === 'recent' ? 0 : -1}
            className={`seg-btn ${activeTab === 'recent' ? 'active' : ''}`}
            onClick={() => setActiveTab('recent')}
            onKeyDown={handleTabKeyDown}
          >
            {pick(
              lang,
              `New Releases Feed (${recentReleases.length})`,
              `Uued mudelid (${recentReleases.length})`
            )}
          </button>
          <button
            type="button"
            role="tab"
            id="tab-catalog"
            aria-controls="panel-catalog"
            aria-selected={activeTab === 'catalog'}
            tabIndex={activeTab === 'catalog' ? 0 : -1}
            className={`seg-btn ${activeTab === 'catalog' ? 'active' : ''}`}
            onClick={() => setActiveTab('catalog')}
            onKeyDown={handleTabKeyDown}
          >
            {pick(
              lang,
              `Full Benchmarked Catalog (${models.length})`,
              `Kõik testitud (${models.length})`
            )}
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div className="search-box">
            <span className="search-icon-pos" aria-hidden="true">
              <SearchIcon size={14} />
            </span>
            <input
              id="radar-search-input"
              type="search"
              aria-label={pick(
                lang,
                'Search models by name, lab, country, or weight type',
                'Otsi mudeleid nime, labori, riigi või kaalude järgi'
              )}
              placeholder={
                activeTab === 'recent'
                  ? pick(lang, 'Filter recent releases… (/)', 'Filtreeri uusi mudeleid… (/)')
                  : pick(lang, 'Search model, lab, country… (/)', 'Otsi mudelit, laborit, riiki… (/)')
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <button type="button" className="btn" onClick={handleExport}>
            <DownloadIcon size={13} />
            <span>
              {csvFeedback
                ? pick(lang, 'Exported ✓', 'Eksporditud ✓')
                : pick(lang, `Export CSV (${models.length})`, `Ekspordi CSV (${models.length})`)}
            </span>
          </button>
          <span className="sr-only" role="status" aria-live="polite">
            {csvFeedback
              ? pick(lang, `Exported ${models.length} models to CSV.`, `${models.length} mudelit eksporditi CSV-faili.`)
              : query.trim()
                ? activeTab === 'recent'
                  ? pick(lang, `${filteredRecent.length} matching recent releases.`, `${filteredRecent.length} sobivat uut mudelit.`)
                  : pick(lang, `${filteredCatalogAll.length} matching benchmarked models.`, `${filteredCatalogAll.length} sobivat testitud mudelit.`)
                : ''}
          </span>
        </div>
      </div>

      <div className="mobile-scroll-cue" aria-hidden="true">
        {pick(lang, '← Swipe table horizontally →', '← Keri tabelit horisontaalselt →')}
      </div>

      <div className="figure-plate-flush">
        {activeTab === 'recent' ? (
          <div
            id="panel-recent"
            role="tabpanel"
            aria-labelledby="tab-recent"
            className="data-table-wrap"
          >
            <table className="data-table">
              <thead>
                <tr>
                  <th aria-sort={recentSortKey === 'name' ? (recentSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" className="dt-sort-btn" onClick={() => toggleRecentSort('name')}>
                      {pick(lang, 'Model Name', 'Mudeli nimi')} {sortArrow(recentSortKey === 'name', recentSortDir)}
                    </button>
                  </th>
                  <th>{pick(lang, 'Provider', 'Pakkuja')}</th>
                  <th aria-sort={recentSortKey === 'date' ? (recentSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" className="dt-sort-btn" onClick={() => toggleRecentSort('date')}>
                      {pick(lang, 'Listed Date', 'Lisatud')} {sortArrow(recentSortKey === 'date', recentSortDir)}
                    </button>
                  </th>
                  <th>{pick(lang, 'Weights', 'Kaalud')}</th>
                  <th>{pick(lang, 'Status', 'Staatus')}</th>
                  <th className="num" aria-sort={recentSortKey === 'input' ? (recentSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" className="dt-sort-btn" onClick={() => toggleRecentSort('input')}>
                      {pick(lang, 'Input / 1M', 'Sisend / 1M')} {sortArrow(recentSortKey === 'input', recentSortDir)}
                    </button>
                  </th>
                  <th className="num" aria-sort={recentSortKey === 'output' ? (recentSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" className="dt-sort-btn" onClick={() => toggleRecentSort('output')}>
                      {pick(lang, 'Output / 1M', 'Väljund / 1M')} {sortArrow(recentSortKey === 'output', recentSortDir)}
                    </button>
                  </th>
                  <th className="num" aria-sort={recentSortKey === 'blended' ? (recentSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" className="dt-sort-btn" onClick={() => toggleRecentSort('blended')}>
                      {pick(lang, 'Blended 3:1', 'Segahind 3:1')} {sortArrow(recentSortKey === 'blended', recentSortDir)}
                    </button>
                  </th>
                  <th className="num" aria-sort={recentSortKey === 'context' ? (recentSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" className="dt-sort-btn" onClick={() => toggleRecentSort('context')}>
                      {pick(lang, 'Context', 'Kontekst')} {sortArrow(recentSortKey === 'context', recentSortDir)}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredRecent.map((r) => {
                  const matchedId = findMatchedModelId(r);
                  return (
                    <tr
                      key={r.id}
                      className={matchedId ? 'clickable' : undefined}
                      onClick={
                        matchedId
                          ? () => {
                              onSelectModel(matchedId);
                              scrollToSection('matrix-section');
                            }
                          : undefined
                      }
                    >
                      <td>
                        {matchedId ? (
                          <button
                            type="button"
                            className="model-select-btn"
                            style={{ fontWeight: 600 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectModel(matchedId);
                              scrollToSection('matrix-section');
                            }}
                          >
                            {r.name} →
                          </button>
                        ) : (
                          <strong style={{ fontWeight: 600 }}>{r.name}</strong>
                        )}
                        <div className="mono model-id-sub">{r.id}</div>
                      </td>
                      <td>{r.provider}</td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {formatDateFull(r.releaseDate, lang)}
                      </td>
                      <td>
                        <span
                          className={`badge ${r.weightType === 'open' ? 'badge-open' : 'badge-closed'}`}
                        >
                          {r.weightType === 'open'
                            ? pick(lang, 'Open', 'Avatud')
                            : pick(lang, 'Closed', 'Suletud')}
                        </span>
                      </td>
                      <td>
                        {matchedId ? (
                          <span className="badge badge-closed">
                            {pick(lang, 'Benchmarked', 'Testitud')}
                          </span>
                        ) : (
                          <span className="badge badge-amber">
                            {r.discoveredLive
                              ? pick(lang, 'New Live · Pending', 'Uus live · ootel')
                              : pick(lang, 'Awaiting ECI', 'ECI ootel')}
                          </span>
                        )}
                      </td>
                      <td className="num">{formatPrice(r.inputPricePer1M)}</td>
                      <td className="num">{formatPrice(r.outputPricePer1M)}</td>
                      <td className="num">{formatPrice(r.blendedPricePer1M)}</td>
                      <td className="num">{formatContext(r.contextLength)}</td>
                    </tr>
                  );
                })}
                {filteredRecent.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      style={{ textAlign: 'center', color: 'var(--ink-secondary)', padding: 24 }}
                    >
                      {pick(
                        lang,
                        `No recent releases match “${query}”.`,
                        `Ükski uus mudel ei vasta otsingule „${query}“.`
                      )}{' '}
                      <button type="button" className="btn btn-sm" onClick={() => setQuery('')}>
                        {pick(lang, 'Clear search', 'Tühjenda otsing')}
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div id="panel-catalog" role="tabpanel" aria-labelledby="tab-catalog">
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th aria-sort={catalogSortKey === 'name' ? (catalogSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="dt-sort-btn" onClick={() => toggleCatalogSort('name')}>
                        {pick(lang, 'Model', 'Mudel')} {sortArrow(catalogSortKey === 'name', catalogSortDir)}
                      </button>
                    </th>
                    <th>{pick(lang, 'Organization', 'Labor')}</th>
                    <th aria-sort={catalogSortKey === 'date' ? (catalogSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="dt-sort-btn" onClick={() => toggleCatalogSort('date')}>
                        {pick(lang, 'Released', 'Ilmunud')} {sortArrow(catalogSortKey === 'date', catalogSortDir)}
                      </button>
                    </th>
                    <th>{pick(lang, 'Weights', 'Kaalud')}</th>
                    <th className="num" aria-sort={catalogSortKey === 'eci' ? (catalogSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="dt-sort-btn" onClick={() => toggleCatalogSort('eci')}>
                        ECI {sortArrow(catalogSortKey === 'eci', catalogSortDir)}
                      </button>
                    </th>
                    <th className="num" aria-sort={catalogSortKey === 'blended' ? (catalogSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="dt-sort-btn" onClick={() => toggleCatalogSort('blended')}>
                        {pick(lang, 'Blended / 1M', 'Segahind / 1M')} {sortArrow(catalogSortKey === 'blended', catalogSortDir)}
                      </button>
                    </th>
                    <th className="num">{pick(lang, 'Input / Out', 'Sisend / välj.')}</th>
                    <th className="num" aria-sort={catalogSortKey === 'context' ? (catalogSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="dt-sort-btn" onClick={() => toggleCatalogSort('context')}>
                        {pick(lang, 'Context', 'Kontekst')} {sortArrow(catalogSortKey === 'context', catalogSortDir)}
                      </button>
                    </th>
                    <th className="num" aria-sort={catalogSortKey === 'benchmarks' ? (catalogSortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="dt-sort-btn" onClick={() => toggleCatalogSort('benchmarks')}>
                        {pick(lang, 'Benchmarks', 'Testid')} {sortArrow(catalogSortKey === 'benchmarks', catalogSortDir)}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleCatalog.map((m) => (
                    <tr
                      key={m.id}
                      className="clickable"
                      onClick={() => {
                        onSelectModel(m.id);
                        scrollToSection('matrix-section');
                      }}
                    >
                      <td>
                        <button
                          type="button"
                          className="model-select-btn"
                          style={{ fontWeight: 600 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectModel(m.id);
                            scrollToSection('matrix-section');
                          }}
                        >
                          {m.name} →
                        </button>
                        {m.livePriceUpdated && (
                          <span className="badge badge-amber" style={{ marginLeft: 6 }}>
                            {pick(lang, 'Live price', 'Live hind')}
                          </span>
                        )}
                      </td>
                      <td>{m.organization}</td>
                      <td className="mono" style={{ fontSize: 12 }}>
                        {formatDateFull(m.releaseDate, lang)}
                      </td>
                      <td>
                        <span
                          className={`badge ${m.weightType === 'open' ? 'badge-open' : 'badge-closed'}`}
                        >
                          {m.weightType === 'open'
                            ? pick(lang, 'Open', 'Avatud')
                            : pick(lang, 'Closed', 'Suletud')}
                        </span>
                      </td>
                      <td className="num">{m.eci.toFixed(1)}</td>
                      <td className="num">{formatPrice(m.blendedPricePer1M)}</td>
                      <td className="num" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                        {formatPrice(m.inputPricePer1M)} / {formatPrice(m.outputPricePer1M)}
                      </td>
                      <td className="num">{formatContext(m.contextLength)}</td>
                      <td className="num">
                        {m.benchmarkCount} / {benchmarks.length}
                      </td>
                    </tr>
                  ))}
                  {visibleCatalog.length === 0 && (
                    <tr>
                      <td
                        colSpan={9}
                        style={{ textAlign: 'center', color: 'var(--ink-secondary)', padding: 24 }}
                      >
                        {pick(
                          lang,
                          `No benchmarked models match “${query}”.`,
                          `Ükski testitud mudel ei vasta otsingule „${query}“.`
                        )}{' '}
                        <button type="button" className="btn btn-sm" onClick={() => setQuery('')}>
                          {pick(lang, 'Clear search', 'Tühjenda otsing')}
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {!query.trim() && filteredCatalogAll.length > 60 && (
              <div className="catalog-footer-bar">
                <span>
                  {pick(
                    lang,
                    `Showing ${visibleCatalog.length} of ${filteredCatalogAll.length} benchmarked models.`,
                    `Kuvatakse ${visibleCatalog.length} / ${filteredCatalogAll.length} testitud mudelist.`
                  )}
                </span>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowAllCatalog((prev) => !prev)}
                >
                  {showAllCatalog
                    ? pick(lang, 'Show top 60 only', 'Näita ainult 60 esimest')
                    : pick(
                        lang,
                        `Show all ${filteredCatalogAll.length} models`,
                        `Näita kõiki ${filteredCatalogAll.length} mudelit`
                      )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
