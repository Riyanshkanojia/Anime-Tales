import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  fetchFeaturedAnime,
  fetchTrendingAnime,
  fetchSeasonalAnime,
  fetchAnimeByIds,
} from '../lib/anilist';
import {
  getBatchVerdictStats,
  getTopPerfectionAnime,
  getUserListItem,
  setUserListStatus,
  removeUserListItem,
} from '../lib/community';
import {
  formatEpisodes,
  formatFormat,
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
import './Home.css';

gsap.registerPlugin(ScrollTrigger);

const HeroBackdrop3D = lazy(() => import('../three/HeroBackdrop3D'));

export default function Home() {
  useDocumentTitle(null, 'Anime-tales — Every story deserves a verdict. Discover anime and cast your verdict.');

  const reducedMotion = useReducedMotion();
  const webglOk = useMemo(() => detectWebGLSupport(), []);
  const sectionsRef = useRef(null);
  const heroCardRef = useRef(null);
  const heroGlareRef = useRef(null);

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
  const [heroSaved, setHeroSaved] = useState(false);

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

  const activeAnime = featured[activeIndex] || null;

  useEffect(() => {
    if (!activeAnime) {
      setHeroSaved(false);
      return;
    }
    getUserListItem(activeAnime.id).then((item) => setHeroSaved(Boolean(item)));
  }, [activeAnime]);

  // Keyboard navigation for featured hero carousel
  useEffect(() => {
    if (!featured.length) return undefined;
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
        return;
      }
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % featured.length);
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + featured.length) % featured.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [featured.length]);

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

  const handleToggleHeroWatchlist = async () => {
    if (!activeAnime) return;
    if (heroSaved) {
      await removeUserListItem(activeAnime.id);
      setHeroSaved(false);
    } else {
      await setUserListStatus(activeAnime.id, 'watchlist');
      setHeroSaved(true);
    }
  };

  const handleArtMove = (e) => {
    if (reducedMotion || !heroCardRef.current) return;
    const rect = heroCardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotY = (x - 0.5) * 16;
    const rotX = (0.5 - y) * 12;
    heroCardRef.current.style.transform = `perspective(1200px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.03, 1.03, 1.03)`;
    if (heroGlareRef.current) {
      heroGlareRef.current.style.background = `radial-gradient(circle at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, rgba(255,245,225,0.22), transparent 56%)`;
    }
  };

  const handleArtLeave = () => {
    if (!heroCardRef.current) return;
    heroCardRef.current.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    if (heroGlareRef.current) {
      heroGlareRef.current.style.background = 'none';
    }
  };

  const activeTitle = getAnimeTitle(activeAnime);
  const activeSynopsis = activeAnime ? stripHtml(activeAnime.description) : '';
  const activeBanner = activeAnime?.bannerImage || activeAnime?.coverImage?.extraLarge || '';
  const activePoster = activeAnime?.coverImage?.extraLarge || activeAnime?.coverImage?.large || '';
  const activeAccent = activeAnime?.coverImage?.color || '#F2A65A';

  const goPrev = () => {
    if (!featured.length) return;
    setActiveIndex((prev) => (prev - 1 + featured.length) % featured.length);
  };

  const goNext = () => {
    if (!featured.length) return;
    setActiveIndex((prev) => (prev + 1) % featured.length);
  };

  return (
    <div ref={sectionsRef}>
      {/* Hero Section — Full-Bleed Editorial Showcase with Real Three.js Radiant Sun Backdrop */}
      <section
        className="hero"
        aria-label="Featured Anime Showcase"
        style={{ '--hero-accent': activeAccent }}
      >
        <div className="hero-backdrop" aria-hidden="true">
          <AnimatePresence mode="wait">
            {activeBanner ? (
              <motion.img
                key={activeBanner}
                src={activeBanner}
                alt=""
                className="hero-backdrop-img"
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 0.34, scale: 1.03 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              />
            ) : null}
          </AnimatePresence>
          <div className="hero-backdrop-vignette" />
        </div>

        {/* Real Three.js / R3F atmospheric 3D sun disc, orbital arcs & ember particles */}
        {webglOk && !reducedMotion && (
          <WebGLErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <HeroBackdrop3D accentColor={activeAccent} />
            </Suspense>
          </WebGLErrorBoundary>
        )}

        {featuredLoading ? (
          <div className="container hero-main">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="skeleton" style={{ height: 18, width: 180 }} />
              <div className="skeleton" style={{ height: 64, width: '85%' }} />
              <div className="skeleton" style={{ height: 78, width: '75%' }} />
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <div className="skeleton" style={{ height: 46, width: 165 }} />
                <div className="skeleton" style={{ height: 46, width: 140 }} />
              </div>
            </div>
            <div className="hero-art-col">
              <div className="skeleton" style={{ width: 290, aspectRatio: '2 / 3', borderRadius: 16 }} />
            </div>
          </div>
        ) : featuredError ? (
          <div className="container hero-main" style={{ gridTemplateColumns: '1fr' }}>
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
        ) : activeAnime ? (
          <>
            <div className="container hero-main">
              {/* Left Column — High-Impact Editorial Typography */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeAnime.id}
                  className="hero-copy-col"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="hero-kicker">
                    <span className="hero-index-pill">
                      {String(activeIndex + 1).padStart(2, '0')} / {String(featured.length).padStart(2, '0')}
                    </span>
                    <span>Every story deserves a verdict</span>
                  </div>

                  {activeAnime.title?.native && (
                    <p className="hero-native" lang="ja">
                      {activeAnime.title.native}
                    </p>
                  )}

                  <h1 className="hero-title">{activeTitle}</h1>

                  {activeSynopsis && <p className="hero-synopsis">{activeSynopsis}</p>}

                  <div className="hero-cta-row">
                    <Link to={`/anime/${activeAnime.id}`} className="btn hero-primary-btn">
                      Explore Anime <ArrowRight size={17} />
                    </Link>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleToggleHeroWatchlist}
                    >
                      {heroSaved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
                      {heroSaved ? 'In Watchlist' : 'Add to Watchlist'}
                    </button>
                  </div>

                  <dl className="hero-meta-grid">
                    <div>
                      <dt className="hero-meta-label">Released</dt>
                      <dd className="hero-meta-value">{activeAnime.year || 'TBA'}</dd>
                    </div>
                    <div>
                      <dt className="hero-meta-label">Episodes</dt>
                      <dd className="hero-meta-value">
                        {formatEpisodes(activeAnime.episodes, activeAnime.format)}
                      </dd>
                    </div>
                    <div>
                      <dt className="hero-meta-label">Format</dt>
                      <dd className="hero-meta-value">{formatFormat(activeAnime.format)}</dd>
                    </div>
                  </dl>

                  {(activeAnime.genres || []).length > 0 && (
                    <div className="hero-genres">
                      {activeAnime.genres.slice(0, 4).map((g) => (
                        <Link
                          key={g}
                          to={`/browse?genre=${encodeURIComponent(g)}`}
                          className="chip"
                        >
                          {g}
                        </Link>
                      ))}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Right Column — Crisp Focal Poster with 3D Mouse-Follow Tilt over the Glowing Orb */}
              <div className="hero-art-col">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeAnime.id}
                    className="hero-art-frame"
                    initial={{ opacity: 0, scale: 0.92, y: 18 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94, y: -12 }}
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    onPointerMove={handleArtMove}
                    onPointerLeave={handleArtLeave}
                  >
                    <div className="hero-art-ghost" aria-hidden="true" />
                    <Link
                      ref={heroCardRef}
                      to={`/anime/${activeAnime.id}`}
                      className="hero-art-card"
                      style={{ display: 'block' }}
                      aria-label={`Open ${activeTitle}`}
                    >
                      {activePoster ? (
                        <img
                          src={activePoster}
                          alt={`${activeTitle} official poster`}
                          loading="eager"
                        />
                      ) : null}
                      {!reducedMotion && (
                        <span ref={heroGlareRef} className="hero-art-glare" aria-hidden="true" />
                      )}
                    </Link>
                    <span className="hero-art-ring-caption">Give Your Verdict</span>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Bottom Featured Selector Strip */}
            <div className="container hero-strip-wrap">
              <div className="hero-strip-header">
                <span className="hero-strip-label">Featured Tales</span>
                <div className="hero-strip-controls">
                  <button
                    type="button"
                    className="hero-strip-arrow"
                    aria-label="Previous featured anime"
                    onClick={goPrev}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    className="hero-strip-arrow"
                    aria-label="Next featured anime"
                    onClick={goNext}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div className="hero-strip" role="tablist" aria-label="Featured anime selector">
                {featured.map((item, idx) => {
                  const thumb = item.bannerImage || item.coverImage?.extraLarge || item.coverImage?.large;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`hero-thumb ${active ? 'hero-thumb--active' : ''}`}
                      onClick={() => setActiveIndex(idx)}
                    >
                      {thumb ? (
                        <img src={thumb} alt="" loading="eager" />
                      ) : null}
                      <div className="hero-thumb-overlay">
                        <span className="hero-thumb-title">{getAnimeTitle(item)}</span>
                        <span className="hero-thumb-meta">{item.year || ''}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : null}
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

      {/* Top Perfection — Real local verdicts */}
      <section
        className="section section-divider reveal-section"
        aria-labelledby="perfection-heading"
      >
        <div className="container">
          <div className="section-header">
            <div>
              <p className="section-eyebrow" style={{ color: 'var(--verdict-perfection)' }}>
                Your Verdicts
              </p>
              <h2 id="perfection-heading" className="section-title">
                Top Perfection
              </h2>
              <p className="section-subtitle">
                Anime you crowned as Perfection — never fabricated, never replaced by star ratings.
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
              <h3>No Perfection verdicts yet</h3>
              <p>
                Open any anime and give it the Perfection verdict to feature it right here.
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
