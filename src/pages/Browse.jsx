import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { ANIME_GENRES, browseAnime } from '../lib/anilist';
import { getAnimeIdsByVerdict, getBatchVerdictStats } from '../lib/community';
import { VERDICTS } from '../utils/verdicts';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import AnimeCard from '../components/anime/AnimeCard';
import AnimeCardSkeleton from '../components/anime/AnimeCardSkeleton';
import './Browse.css';

const SORT_OPTIONS = [
  { value: 'POPULARITY_DESC', label: 'Most Popular' },
  { value: 'TRENDING_DESC', label: 'Trending' },
  { value: 'START_DATE_DESC', label: 'Newest First' },
  { value: 'TITLE_ROMAJI', label: 'Title A–Z' },
];

export default function Browse() {
  useDocumentTitle('Browse Anime', 'Search and filter real anime by genre, release year, and community verdict.');

  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const genre = searchParams.get('genre') || '';
  const year = searchParams.get('year') || '';
  const verdict = searchParams.get('verdict') || '';
  const sort = searchParams.get('sort') || 'POPULARITY_DESC';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(q);
  const [results, setResults] = useState([]);
  const [pageInfo, setPageInfo] = useState({ currentPage: 1, lastPage: 1, hasNextPage: false, total: 0 });
  const [verdictMap, setVerdictMap] = useState(() => new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear();
    const list = [];
    for (let y = current + 1; y >= 1985; y -= 1) list.push(y);
    return list;
  }, []);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, String(value));
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== q) {
        updateParam('q', searchInput.trim());
      }
    }, 320);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function run() {
      setLoading(true);
      setError(null);
      try {
        let filteredIds = null;
        if (verdict) {
          filteredIds = await getAnimeIdsByVerdict(verdict);
          if (filteredIds.length === 0) {
            if (!cancelled) {
              setResults([]);
              setPageInfo({ currentPage: 1, lastPage: 1, hasNextPage: false, total: 0 });
              setLoading(false);
            }
            return;
          }
        }

        const res = await browseAnime(
          { search: q, genre, year, sort, page, perPage: 20, ids: filteredIds },
          controller.signal
        );
        if (cancelled) return;
        setResults(res.media);
        setPageInfo(res.pageInfo);

        const stats = await getBatchVerdictStats(res.media.map((m) => m.id));
        if (!cancelled) setVerdictMap(stats);
      } catch (err) {
        if (!cancelled && err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [q, genre, year, verdict, sort, page]);

  const hasFilters = Boolean(q || genre || year || verdict || sort !== 'POPULARITY_DESC');

  return (
    <div className="page-shell container">
      <div className="browse-head">
        <p className="section-eyebrow">Discovery Catalog</p>
        <h1 className="browse-title">Browse Anime</h1>
        <p className="section-subtitle">
          Combine search, genre, release year, and real community verdicts to find your next story.
        </p>
      </div>

      <form
        className="browse-filters"
        onSubmit={(e) => {
          e.preventDefault();
          updateParam('q', searchInput.trim());
        }}
        role="search"
        aria-label="Filter anime"
      >
        <div className="browse-search-wrap">
          <Search size={16} aria-hidden="true" />
          <label htmlFor="browse-search" className="sr-only">
            Search anime title
          </label>
          <input
            id="browse-search"
            type="search"
            className="input"
            placeholder="Search anime title..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="filter-genre" className="sr-only">
            Genre
          </label>
          <select
            id="filter-genre"
            className="select"
            value={genre}
            onChange={(e) => updateParam('genre', e.target.value)}
          >
            <option value="">All Genres</option>
            {ANIME_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-year" className="sr-only">
            Release Year
          </label>
          <select
            id="filter-year"
            className="select"
            value={year}
            onChange={(e) => updateParam('year', e.target.value)}
          >
            <option value="">All Years</option>
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-verdict" className="sr-only">
            Community Verdict
          </label>
          <select
            id="filter-verdict"
            className="select"
            value={verdict}
            onChange={(e) => updateParam('verdict', e.target.value)}
          >
            <option value="">All Verdicts</option>
            {VERDICTS.map((v) => (
              <option key={v.key} value={v.key}>
                {v.shortLabel}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-sort" className="sr-only">
            Sort by
          </label>
          <select
            id="filter-sort"
            className="select"
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={clearFilters}
          disabled={!hasFilters}
          title="Clear all filters"
        >
          <RotateCcw size={14} /> Clear
        </button>
      </form>

      <div className="browse-status-row">
        <span>
          {loading
            ? 'Loading anime…'
            : `${results.length} ${results.length === 1 ? 'result' : 'results'} on page ${pageInfo.currentPage || page}`}
        </span>
        <span className="anilist-inline-note">
          Metadata from{' '}
          <a href="https://anilist.co" target="_blank" rel="noreferrer">
            AniList
          </a>
        </span>
      </div>

      {error ? (
        <div className="state-panel">
          <span className="state-panel-icon">
            <AlertCircle size={22} />
          </span>
          <h3>Search failed</h3>
          <p>{error}</p>
        </div>
      ) : loading ? (
        <div className="anime-grid">
          {Array.from({ length: 10 }).map((_, i) => (
            <AnimeCardSkeleton key={i} />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="state-panel">
          <h3>No matching anime found</h3>
          <p>
            {verdict
              ? 'No anime currently holds that dominant community verdict yet. Clear the verdict filter or cast your vote on an anime page.'
              : 'Try broadening your search keywords or clearing one or more filters.'}
          </p>
          {hasFilters && (
            <button type="button" className="btn btn-primary btn-sm" onClick={clearFilters}>
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="anime-grid">
            {results.map((anime) => (
              <AnimeCard
                key={anime.id}
                anime={anime}
                verdictStats={verdictMap.get(anime.id)}
              />
            ))}
          </div>

          <div className="pagination">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => updateParam('page', page - 1)}
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <span className="pagination-info">
              Page {pageInfo.currentPage || page}
              {pageInfo.lastPage ? ` of ${pageInfo.lastPage}` : ''}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!pageInfo.hasNextPage}
              onClick={() => updateParam('page', page + 1)}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
