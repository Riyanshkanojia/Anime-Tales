import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Bookmark, BookmarkCheck, CheckCircle2 } from 'lucide-react';
import { fetchAnimeById } from '../lib/anilist';
import {
  getVerdictStats,
  getUserVote,
  getReviews,
  getUserListItem,
  setUserListStatus,
  removeUserListItem,
} from '../lib/community';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useReducedMotion } from '../hooks/useMediaQuery';
import { detectWebGLSupport } from '../utils/webgl';
import {
  formatEpisodes,
  formatFormat,
  formatSeason,
  formatStatus,
  getAnimeTitle,
  stripHtml,
} from '../utils/format';
import { EMPTY_VERDICT_STATS } from '../utils/verdicts';
import VerdictMeter from '../components/verdict/VerdictMeter';
import ReviewSection from '../components/reviews/ReviewSection';
import WebGLErrorBoundary from '../three/WebGLErrorBoundary';
import './AnimeDetail.css';

const FloatingPoster = lazy(() => import('../three/FloatingPoster'));

export default function AnimeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isConfigured } = useAuth();
  const reducedMotion = useReducedMotion();
  const webglOk = useMemo(() => detectWebGLSupport(), []);

  const [anime, setAnime] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [stats, setStats] = useState({ ...EMPTY_VERDICT_STATS, anime_id: Number(id) });
  const [statsLoading, setStatsLoading] = useState(true);
  const [userVote, setUserVote] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [listItem, setListItem] = useState(null);
  const [listBusy, setListBusy] = useState(false);

  const title = anime ? getAnimeTitle(anime) : 'Anime Details';
  useDocumentTitle(title, anime ? stripHtml(anime.description).slice(0, 155) : undefined);

  const loadCommunity = useCallback(async () => {
    if (!id) return;
    setStatsLoading(true);
    try {
      const [nextStats, nextReviews, nextVote, nextListItem] = await Promise.all([
        getVerdictStats(id),
        getReviews(id),
        user ? getUserVote(user.id, id) : Promise.resolve(null),
        user ? getUserListItem(user.id, id) : Promise.resolve(null),
      ]);
      setStats(nextStats);
      setReviews(nextReviews);
      setUserVote(nextVote);
      setListItem(nextListItem);
    } finally {
      setStatsLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchAnimeById(id, controller.signal)
      .then((data) => setAnime(data))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    loadCommunity();
  }, [loadCommunity]);

  const handleListToggle = async (targetType) => {
    if (!user) {
      navigate('/login', { state: { from: `/anime/${id}` } });
      return;
    }
    if (!isConfigured) return;
    setListBusy(true);
    try {
      if (listItem?.list_type === targetType) {
        await removeUserListItem(user.id, id);
        setListItem(null);
      } else {
        const updated = await setUserListStatus(user.id, id, targetType);
        setListItem(updated);
      }
    } finally {
      setListBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="page-shell container section">
        <div className="skeleton" style={{ height: 280, marginBottom: '2rem' }} />
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '2rem' }}>
          <div className="skeleton" style={{ aspectRatio: '2 / 3' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="skeleton" style={{ height: 42, width: '60%' }} />
            <div className="skeleton" style={{ height: 140 }} />
            <div className="skeleton" style={{ height: 220 }} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !anime) {
    return (
      <div className="page-shell container section">
        <div className="state-panel">
          <span className="state-panel-icon">
            <AlertCircle size={22} />
          </span>
          <h3>Could not load this anime</h3>
          <p>{error || 'The requested anime could not be found.'}</p>
          <Link to="/browse" className="btn btn-primary btn-sm">
            Back to Browse
          </Link>
        </div>
      </div>
    );
  }

  const poster = anime.coverImage?.extraLarge || anime.coverImage?.large;
  const synopsis = stripHtml(anime.description);
  const altTitles = [anime.title?.romaji, anime.title?.native].filter(
    (t) => t && t !== title
  );
  const isWatchlist = listItem?.list_type === 'watchlist';
  const isWatched = listItem?.list_type === 'watched';

  const posterFallback = (
    <div className="floating-fallback">
      {poster ? <img src={poster} alt={`${title} poster`} /> : null}
    </div>
  );

  return (
    <div>
      {/* Hero Banner */}
      <div className="detail-hero">
        {anime.bannerImage ? (
          <img
            src={anime.bannerImage}
            alt=""
            className="detail-banner-img"
            aria-hidden="true"
          />
        ) : null}
        <div className="detail-banner-overlay" aria-hidden="true" />
        <div className="container" style={{ position: 'relative', zIndex: 2, paddingBottom: '12rem' }}>
          <Link to="/browse" className="btn btn-ghost btn-sm" style={{ marginLeft: '-0.85rem' }}>
            <ArrowLeft size={16} /> Back to Browse
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <div className="container detail-layout">
        <div className="detail-poster-col">
          {webglOk ? (
            <WebGLErrorBoundary fallback={posterFallback}>
              <Suspense fallback={posterFallback}>
                <FloatingPoster
                  imageUrl={poster}
                  alt={`${title} poster`}
                  reducedMotion={reducedMotion}
                />
              </Suspense>
            </WebGLErrorBoundary>
          ) : (
            posterFallback
          )}

          <div className="detail-list-actions">
            <button
              type="button"
              className={`btn btn-sm ${isWatchlist ? 'btn-primary' : 'btn-secondary'}`}
              disabled={listBusy || (user && !isConfigured)}
              onClick={() => handleListToggle('watchlist')}
            >
              {isWatchlist ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
              {isWatchlist ? 'Saved' : 'Watchlist'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${isWatched ? 'btn-primary' : 'btn-secondary'}`}
              disabled={listBusy || (user && !isConfigured)}
              onClick={() => handleListToggle('watched')}
            >
              <CheckCircle2 size={15} />
              {isWatched ? 'Watched' : 'Mark Watched'}
            </button>
          </div>
          {!isConfigured && (
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', maxWidth: 260 }}>
              Connect Supabase to save Watchlist and Watched lists.
            </p>
          )}
        </div>

        <div className="detail-main-col">
          <div>
            <h1 className="detail-title">{title}</h1>
            {altTitles.length > 0 && (
              <p className="detail-alt-titles">{altTitles.join(' · ')}</p>
            )}
            <div className="detail-chips">
              {(anime.genres || []).map((g) => (
                <Link key={g} to={`/browse?genre=${encodeURIComponent(g)}`} className="chip">
                  {g}
                </Link>
              ))}
            </div>
          </div>

          <dl className="detail-facts">
            <div>
              <dt className="detail-fact-label">Year / Season</dt>
              <dd className="detail-fact-value">{formatSeason(anime.season, anime.year)}</dd>
            </div>
            <div>
              <dt className="detail-fact-label">Episodes</dt>
              <dd className="detail-fact-value">{formatEpisodes(anime.episodes, anime.format)}</dd>
            </div>
            <div>
              <dt className="detail-fact-label">Format</dt>
              <dd className="detail-fact-value">{formatFormat(anime.format)}</dd>
            </div>
            <div>
              <dt className="detail-fact-label">Status</dt>
              <dd className="detail-fact-value">{formatStatus(anime.status)}</dd>
            </div>
          </dl>

          {synopsis && (
            <section aria-labelledby="synopsis-heading">
              <h2 id="synopsis-heading" style={{ fontSize: '1.15rem', marginBottom: '0.55rem' }}>
                Synopsis
              </h2>
              <p className="detail-synopsis">{synopsis}</p>
            </section>
          )}

          {/* Four-Verdict Community Meter */}
          <VerdictMeter
            stats={stats}
            userVerdict={userVote?.verdict || null}
            loading={statsLoading}
          />

          {/* Verdict Submission & Community Reviews */}
          <ReviewSection
            animeId={anime.id}
            userVote={userVote}
            reviews={reviews}
            onCommunityChanged={loadCommunity}
          />

          <p className="anilist-inline-note">
            Official anime metadata and artwork sourced from{' '}
            <a href={`https://anilist.co/anime/${anime.id}`} target="_blank" rel="noreferrer">
              AniList (ID #{anime.id})
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
