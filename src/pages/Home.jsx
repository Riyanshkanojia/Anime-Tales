import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ChevronLeft, ChevronRight, AlertCircle, Sparkles } from 'lucide-react';
import {
  fetchFeaturedAnime,
  fetchTrendingAnime,
  fetchSeasonalAnime,
  fetchAnimeByIds,
} from '../lib/anilist';
import { getBatchVerdictStats, getTopPerfectionAnime } from '../lib/community';
import {
  formatEpisodes,
  formatSeason,
  getAnimeTitle,
  stripHtml,
} from '../utils/format';
import { detectWebGLSupport } from '../utils/webgl';
import { useReducedMotion } from '../hooks/useMediaQuery';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import AnimeCard from '../components/anime/AnimeCard';
import AnimeCardSkeleton from '../components/anime/AnimeCardSkeleton';
import WebGLErrorBoundary from '../three/WebGLErrorBoundary';
import SceneFallback from '../three/SceneFallback';
import './Home.css';

gsap.registerPlugin(ScrollTrigger);

const PosterCarousel = lazy(() => import('../three/PosterCarousel'));

export default function Home() {
  useDocumentTitle(null, 'Anime-tales — Every story deserves a verdict. Discover anime and cast your verdict.');

  const reducedMotion = useReducedMotion();
  const webglOk = useMemo(() => detectWebGLSupport(), []);
  const sectionsRef = useRef(null);

  const [featured, setFeatured] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const [trending, setTrending] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [trendingError, setTrendingError] = useState(null);

  const [seasonal, setSeasonal] = useState({ media: [], season: '', year: null });
  const [seasonalLoading, setSeasonalLoading] = useState(true);
  const [seasonalError, setSeasonalError] = useState(null);

  const [topPerfection, setTopPerfection] = useState([]);
  const [topPerfectionLoading, setTopPerfectionLoading] = useState(true);

  const [verdictMap, setVerdictMap] = useState(() => new Map());

  const loadData = useCallback(() => {
    const controller = new AbortController();

    setFeaturedLoading(true);
    setFeaturedError(null);
    fetchFeaturedAnime(controller.signal)
      .then((list) => {
        setFeatured(list);
        setActiveIndex(0);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setFeaturedError(err.message);
      })
      .finally(() => setFeaturedLoading(false));

    setTrendingLoading(true);
    setTrendingError(null);
    fetchTrendingAnime({ page: 1, perPage: 12 }, controller.signal)
      .then(async (res) => {
        setTrending(res.media);
        const stats = await getBatchVerdictStats(res.media.map((m) => m.id));
        setVerdictMap((prev) => new Map([...prev, ...stats]));
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setTrendingError(err.message);
      })
      .finally(() => setTrendingLoading(false));

    setSeasonalLoading(true);
    setSeasonalError(null);
    fetchSeasonalAnime({ page: 1, perPage: 12 }, controller.signal)
      .then(async (res) => {
        setSeasonal(res);
        const stats = await getBatchVerdictStats(res.media.map((m) => m.id));
        setVerdictMap((prev) => new Map([...prev, ...stats]));
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setSeasonalError(err.message);
      })
      .finally(() => setSeasonalLoading(false));

    setTopPerfectionLoading(true);
    getTopPerfectionAnime(8)
      .then(async (statsRows) => {
        if (!statsRows.length) {
          setTopPerfection([]);
          return;
        }
        const media = await fetchAnimeByIds(
          statsRows.map((s) => s.anime_id),
          controller.signal
        );
        const statsById = new Map(statsRows.map((s) => [s.anime_id, s]));
        setVerdictMap((prev) => new Map([...prev, ...statsById]));
        setTopPerfection(media);
      })
      .catch(() => setTopPerfection([]))
      .finally(() => setTopPerfectionLoading(false));

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const cleanup = loadData();
    return cleanup;
  }, [loadData]);

  // GSAP ScrollTrigger editorial section reveals
  useEffect(() => {
    if (reducedMotion || !sectionsRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.reveal-section').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.72,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });
    }, sectionsRef);
    return () => ctx.revert();
  }, [reducedMotion, trendingLoading, seasonalLoading]);

  const activeAnime = featured[activeIndex] || null;
  const activeTitle = getAnimeTitle(activeAnime);
  const activeSynopsis = activeAnime ? stripHtml(activeAnime.description) : '';
  const activeBanner = activeAnime?.bannerImage || activeAnime?.coverImage?.extraLarge || '';

  const goPrev = () => {
    if (!featured.length) return;
    setActiveIndex((prev) => (prev - 1 + featured.length) % featured.length);
  };

  const goNext = () => {
    if (!featured.length) return;
    setActiveIndex((prev) => (prev + 1) % featured.length);
  };

  const fallbackUI = (
    <SceneFallback
      animeList={featured}
      activeIndex={activeIndex}
      onSelect={setActiveIndex}
    />
  );

  return (
    <div ref={sectionsRef}>
      {/* Hero Section — 3D Interactive Poster Carousel */}
      <section className="hero" aria-label="Featured Anime Showcase">
        <div className="hero-backdrop" aria-hidden="true">
          {activeBanner ? (
            <img key={activeBanner} src={activeBanner} alt="" className="hero-backdrop-img" />
          ) : null}
          <div className="hero-backdrop-vignette" />
        </div>

        <div className="hero-stage">
          {featuredLoading ? (
            <div className="container" style={{ display: 'flex', justifyContent: 'center', gap: '1.25rem' }}>
              <div className="skeleton" style={{ width: 170, height: 255, opacity: 0.45 }} />
              <div className="skeleton" style={{ width: 230, height: 345 }} />
              <div className="skeleton" style={{ width: 170, height: 255, opacity: 0.45 }} />
            </div>
          ) : featuredError ? (
            <div className="container">
              <div className="state-panel">
                <span className="state-panel-icon">
                  <AlertCircle size={22} />
                </span>
                <h3>Could not load featured anime</h3>
                <p>{featuredError}</p>
                <button type="button" className="btn btn-primary btn-sm" onClick={loadData}>
                  Retry
                </button>
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="hero-nav-btn hero-nav-btn--prev"
                aria-label="Previous featured anime"
                onClick={goPrev}
              >
                <ChevronLeft size={20} />
              </button>

              {webglOk && !reducedMotion ? (
                <WebGLErrorBoundary fallback={fallbackUI}>
                  <Suspense fallback={fallbackUI}>
                    <PosterCarousel
                      animeList={featured}
                      activeIndex={activeIndex}
                      onFocusChange={setActiveIndex}
                    />
                  </Suspense>
                </WebGLErrorBoundary>
              ) : (
                fallbackUI
              )}

              <button
                type="button"
                className="hero-nav-btn hero-nav-btn--next"
                aria-label="Next featured anime"
                onClick={goNext}
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}
        </div>

        {activeAnime && (
          <div className="container hero-copy">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeAnime.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="hero-eyebrow">Every story deserves a verdict</p>
                <h1 className="hero-title">{activeTitle}</h1>
                <div className="hero-meta">
                  {activeAnime.year && <span>{activeAnime.year}</span>}
                  <span>·</span>
                  <span>{formatEpisodes(activeAnime.episodes, activeAnime.format)}</span>
                  {(activeAnime.genres || []).slice(0, 3).map((g) => (
                    <span className="chip" key={g}>
                      {g}
                    </span>
                  ))}
                </div>
                {activeSynopsis && <p className="hero-synopsis">{activeSynopsis}</p>}
              </motion.div>
            </AnimatePresence>

            <div className="hero-cta-group">
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <Link to={`/anime/${activeAnime.id}`} className="btn btn-primary">
                  Explore Anime <ArrowRight size={17} />
                </Link>
                <Link to="/browse" className="btn btn-secondary">
                  Browse All
                </Link>
              </div>

              <div className="hero-dots" role="tablist" aria-label="Featured anime selector">
                {featured.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIndex}
                    aria-label={`Select ${getAnimeTitle(item)}`}
                    className={`hero-dot ${idx === activeIndex ? 'hero-dot--active' : ''}`}
                    onClick={() => setActiveIndex(idx)}
                  />
                ))}
              </div>
              {webglOk && !reducedMotion && (
                <p className="hero-drag-hint">Drag posters to rotate · Click to focus</p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Trending Anime */}
      <section className="section container reveal-section" aria-labelledby="trending-heading">
        <div className="section-header">
          <div>
            <p className="section-eyebrow">Live from AniList</p>
            <h2 id="trending-heading" className="section-title">
              Trending Now
            </h2>
          </div>
          <Link to="/browse?sort=TRENDING_DESC" className="btn btn-ghost btn-sm">
            View all <ArrowRight size={15} />
          </Link>
        </div>

        {trendingError ? (
          <div className="state-panel">
            <AlertCircle size={22} style={{ color: 'var(--accent)' }} />
            <h3>Unable to load trending anime</h3>
            <p>{trendingError}</p>
          </div>
        ) : (
          <div className="shelf-scroll">
            {trendingLoading
              ? Array.from({ length: 6 }).map((_, i) => <AnimeCardSkeleton key={i} />)
              : trending.map((anime) => (
                  <AnimeCard
                    key={anime.id}
                    anime={anime}
                    verdictStats={verdictMap.get(anime.id)}
                  />
                ))}
          </div>
        )}
      </section>

      {/* Top Perfection — Real database-backed community votes only */}
      <section
        className="section section-divider reveal-section"
        aria-labelledby="perfection-heading"
      >
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-eyebrow" style={{ color: 'var(--verdict-perfection)' }}>
                Community Ranked
              </p>
              <h2 id="perfection-heading" className="section-title">
                Top Perfection
              </h2>
              <p className="section-subtitle">
                Ranked solely by verified community Perfection votes — never fabricated, never
                replaced by star ratings.
              </p>
            </div>
            <Link to="/browse?verdict=PERFECTION" className="btn btn-ghost btn-sm">
              Explore verdicts <ArrowRight size={15} />
            </Link>
          </div>

          {topPerfectionLoading ? (
            <div className="anime-grid">
              {Array.from({ length: 4 }).map((_, i) => (
                <AnimeCardSkeleton key={i} />
              ))}
            </div>
          ) : topPerfection.length === 0 ? (
            <div className="state-panel">
              <span
                className="state-panel-icon"
                style={{ color: 'var(--verdict-perfection)', borderColor: 'rgba(168,85,247,0.35)' }}
              >
                <Sparkles size={22} />
              </span>
              <h3>No community rankings yet</h3>
              <p>
                Top Perfection fills up automatically as viewers cast real verdicts. Open any anime
                and be the first to crown a story as Perfection.
              </p>
              <Link to="/browse" className="btn btn-secondary btn-sm">
                Discover an Anime to Rate
              </Link>
            </div>
          ) : (
            <div className="anime-grid">
              {topPerfection.map((anime) => (
                <AnimeCard
                  key={anime.id}
                  anime={anime}
                  verdictStats={verdictMap.get(anime.id)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* New This Season */}
      <section
        className="section section-divider container reveal-section"
        aria-labelledby="seasonal-heading"
      >
        <div className="section-header">
          <div>
            <p className="section-eyebrow">
              {seasonal.season ? formatSeason(seasonal.season, seasonal.year) : 'Current Broadcast'}
            </p>
            <h2 id="seasonal-heading" className="section-title">
              New This Season
            </h2>
          </div>
          <p className="anilist-inline-note">
            Data provided by{' '}
            <a href="https://anilist.co" target="_blank" rel="noreferrer">
              AniList
            </a>
          </p>
        </div>

        {seasonalError ? (
          <div className="state-panel">
            <AlertCircle size={22} style={{ color: 'var(--accent)' }} />
            <h3>Unable to load seasonal anime</h3>
            <p>{seasonalError}</p>
          </div>
        ) : (
          <div className="shelf-scroll">
            {seasonalLoading
              ? Array.from({ length: 6 }).map((_, i) => <AnimeCardSkeleton key={i} />)
              : seasonal.media.map((anime) => (
                  <AnimeCard
                    key={anime.id}
                    anime={anime}
                    verdictStats={verdictMap.get(anime.id)}
                    showSeason
                  />
                ))}
          </div>
        )}
      </section>
    </div>
  );
}
