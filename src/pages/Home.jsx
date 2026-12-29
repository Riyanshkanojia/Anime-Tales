import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  AlertCircle,
  Search,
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
  useDocumentTitle(null, 'Anime-tales — Every story deserves a verdict.');

  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const webglOk = useMemo(() => detectWebGLSupport(), []);
  const sectionsRef = useRef(null);
  const artCardRef = useRef(null);
  const glareRef = useRef(null);

  const [heroSearch, setHeroSearch] = useState('');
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
    fetchTrendingAnime({ page: 1, perPage: 8 }, controller.signal)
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

  useEffect(() => {
    if (!featured.length) return undefined;
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') setActiveIndex((p) => (p + 1) % featured.length);
      else if (e.key === 'ArrowLeft') setActiveIndex((p) => (p - 1 + featured.length) % featured.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [featured.length]);

  useEffect(() => {
    if (reducedMotion || !sectionsRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.reveal-section').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 86%', once: true },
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

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/browse?q=${encodeURIComponent(q)}` : '/browse');
  };

  const handleArtMove = (e) => {
    if (reducedMotion || !artCardRef.current) return;
    const rect = artCardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotY = (x - 0.5) * 16;
    const rotX = (0.5 - y) * 12;
    artCardRef.current.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.03, 1.03, 1.03)`;
    if (glareRef.current) {
      glareRef.current.style.background = `radial-gradient(circle at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, rgba(255,240,235,0.24), transparent 56%)`;
    }
  };

  const handleArtLeave = () => {
    if (!artCardRef.current) return;
    artCardRef.current.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    if (glareRef.current) glareRef.current.style.background = 'none';
  };

  const activeTitle = getAnimeTitle(activeAnime);
  const activeSynopsis = activeAnime ? stripHtml(activeAnime.description) : '';
  const activeBanner = activeAnime?.bannerImage || activeAnime?.coverImage?.extraLarge || '';
  const activePoster = activeAnime?.coverImage?.extraLarge || activeAnime?.coverImage?.large || '';
  const progressPct = featured.length ? ((activeIndex + 1) / featured.length) * 100 : 0;

  return (
    <div ref={sectionsRef}>
      {/* Framed Cinematic Showcase Stage (inspired by both reference designs) */}
      <section className="showcase-outer" aria-label="Featured Anime Showcase">
        <div className="showcase-ambient-bg" aria-hidden="true">
          {activeBanner ? (
            <img key={activeBanner} src={activeBanner} alt="" className="showcase-ambient-img" />
          ) : null}
          <div className="showcase-ambient-fade" />
        </div>

        <div className="container">
          <div className="showcase-frame">
            <div className="showcase-corner-arc" aria-hidden="true" />

            <div className="showcase-banner" aria-hidden="true">
              <AnimatePresence mode="wait">
                {activeBanner ? (
                  <motion.img
                    key={activeBanner}
                    src={activeBanner}
                    alt=""
                    className="showcase-banner-img"
                    initial={{ opacity: 0, scale: 1.06 }}
                    animate={{ opacity: 0.36, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                  />
                ) : null}
              </AnimatePresence>
              <div className="showcase-banner-mask" />
            </div>

            {/* Real Three.js GLSL Glowing Crimson Sun Disc + Drifting Embers */}
            {webglOk && !reducedMotion && (
              <WebGLErrorBoundary fallback={null}>
                <Suspense fallback={null}>
                  <HeroBackdrop3D accentColor="#FF4D2D" />
                </Suspense>
              </WebGLErrorBoundary>
            )}

            {featuredLoading ? (
              <div className="showcase-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div className="skeleton" style={{ height: 18, width: 160 }} />
                  <div className="skeleton" style={{ height: 60, width: '85%' }} />
                  <div className="skeleton" style={{ height: 74, width: '75%' }} />
                </div>
                <div className="showcase-art-col">
                  <div className="skeleton" style={{ width: 250, aspectRatio: '2 / 3', borderRadius: 18 }} />
                </div>
              </div>
            ) : featuredError ? (
              <div className="showcase-body" style={{ gridTemplateColumns: '1fr' }}>
                <div className="state-panel">
                  <AlertCircle size={24} style={{ color: 'var(--accent)' }} />
                  <h3>Could not load featured anime</h3>
                  <p>{featuredError}</p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={loadData}>
                    Retry
                  </button>
                </div>
              </div>
            ) : activeAnime ? (
              <>
                <div className="showcase-body">
                  {/* Left editorial column */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeAnime.id}
                      className="showcase-copy"
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {activeAnime.title?.native && (
                        <p className="showcase-native" lang="ja">
                          {activeAnime.title.native}
                        </p>
                      )}
                      <h1 className="showcase-title">{activeTitle}</h1>
                      {activeSynopsis && <p className="showcase-synopsis">{activeSynopsis}</p>}

                      <div className="showcase-actions">
                        <Link to={`/anime/${activeAnime.id}`} className="btn btn-primary">
                          Explore Anime <ArrowRight size={17} />
                        </Link>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={handleToggleHeroWatchlist}
                        >
                          {heroSaved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
                          {heroSaved ? 'Saved' : 'Watchlist'}
                        </button>
                      </div>

                      <dl className="showcase-stats">
                        <div>
                          <dt className="showcase-stat-label">Released</dt>
                          <dd className="showcase-stat-value">{activeAnime.year || 'TBA'}</dd>
                        </div>
                        <div>
                          <dt className="showcase-stat-label">Episodes</dt>
                          <dd className="showcase-stat-value">
                            {formatEpisodes(activeAnime.episodes, activeAnime.format)}
                          </dd>
                        </div>
                        <div>
                          <dt className="showcase-stat-label">Format</dt>
                          <dd className="showcase-stat-value">{formatFormat(activeAnime.format)}</dd>
                        </div>
                      </dl>

                      {(activeAnime.genres || []).length > 0 && (
                        <div className="showcase-genres">
                          {activeAnime.genres.slice(0, 4).map((g) => (
                            <Link key={g} to={`/browse?genre=${encodeURIComponent(g)}`} className="chip">
                              {g}
                            </Link>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>

                  {/* Center-right focal poster floating over the glowing 3D crimson sun */}
                  <div className="showcase-art-col">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeAnime.id}
                        initial={{ opacity: 0, scale: 0.92, y: 16 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: -10 }}
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <Link
                          ref={artCardRef}
                          to={`/anime/${activeAnime.id}`}
                          className="showcase-art-card"
                          onPointerMove={handleArtMove}
                          onPointerLeave={handleArtLeave}
                          aria-label={`Open ${activeTitle}`}
                        >
                          {activePoster ? (
                            <img src={activePoster} alt={`${activeTitle} official poster`} loading="eager" />
                          ) : null}
                          {!reducedMotion && (
                            <span ref={glareRef} className="showcase-art-glare" aria-hidden="true" />
                          )}
                        </Link>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Right vertical slide progress rail (Ref 1) */}
                  <div className="showcase-rail" aria-hidden="true">
                    <div className="showcase-rail-track">
                      <div className="showcase-rail-fill" style={{ height: `${progressPct}%` }} />
                    </div>
                    <span className="showcase-rail-num">
                      {String(activeIndex + 1).padStart(2, '0')}
                    </span>
                  </div>
                </div>

                {/* Bottom frosted search bar + horizontal thumbnail strip (Ref 1 & Ref 2) */}
                <div className="showcase-dock">
                  <div className="showcase-dock-top">
                    <span className="showcase-dock-title">Featured Stories</span>
                    <form className="showcase-search" onSubmit={handleHeroSearch} role="search">
                      <Search size={15} aria-hidden="true" />
                      <label htmlFor="hero-inline-search" className="sr-only">
                        Search anime
                      </label>
                      <input
                        id="hero-inline-search"
                        type="search"
                        placeholder="Search anime..."
                        value={heroSearch}
                        onChange={(e) => setHeroSearch(e.target.value)}
                      />
                    </form>
                  </div>

                  <div className="showcase-strip" role="tablist" aria-label="Select featured anime">
                    {featured.map((item, idx) => {
                      const thumb = item.bannerImage || item.coverImage?.extraLarge || item.coverImage?.large;
                      const active = idx === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          className={`showcase-thumb ${active ? 'showcase-thumb--active' : ''}`}
                          onClick={() => setActiveIndex(idx)}
                        >
                          {thumb ? <img src={thumb} alt="" loading="eager" /> : null}
                          <div className="showcase-thumb-overlay">
                            <span className="showcase-thumb-title">{getAnimeTitle(item)}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </section>

      {/* Trending Now — Wide Cinematic Cards (Ref 2 inspired) */}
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
        ) : trendingLoading ? (
          <div className="wide-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ aspectRatio: '16 / 9', borderRadius: 14 }} />
            ))}
          </div>
        ) : (
          <div className="wide-grid">
            {trending.map((anime) => {
              const title = getAnimeTitle(anime);
              const img = anime.bannerImage || anime.coverImage?.extraLarge || anime.coverImage?.large;
              return (
                <Link key={anime.id} to={`/anime/${anime.id}`} className="wide-card">
                  {img ? <img src={img} alt={title} loading="lazy" /> : null}
                  <div className="wide-card-overlay">
                    <h3 className="wide-card-title">{title}</h3>
                    <p className="wide-card-meta">
                      {[anime.year, anime.genres?.[0], anime.episodes ? `${anime.episodes} ep` : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Top Perfection — Real local verdicts */}
      <section className="section section-divider reveal-section" aria-labelledby="perfection-heading">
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
              <p>Open any anime and give it the Perfection verdict to feature it right here.</p>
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
      <section className="section section-divider container reveal-section" aria-labelledby="seasonal-heading">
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
