import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { getAnimeTitle, formatSeason } from '../../utils/format';
import { getDominantVerdict } from '../../utils/verdicts';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import './AnimeCard.css';

export default function AnimeCard({ anime, verdictStats, showSeason = false, footerAction = null }) {
  const cardRef = useRef(null);
  const reducedMotion = useReducedMotion();

  if (!anime) return null;

  const title = getAnimeTitle(anime);
  const poster = anime.coverImage?.extraLarge || anime.coverImage?.large;
  const genres = (anime.genres || []).slice(0, 2).join(' · ');
  const dominant = getDominantVerdict(verdictStats);
  const metaRight = showSeason
    ? formatSeason(anime.season, anime.year)
    : anime.year || '';

  const handleMouseMove = (e) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    cardRef.current.style.transform = `perspective(800px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-3px)`;
  };

  const handleMouseLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = '';
  };

  return (
    <article
      ref={cardRef}
      className="anime-card"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <Link to={`/anime/${anime.id}`} className="anime-card-link" aria-label={`View ${title}`}>
        <div className="anime-card-poster-wrap">
          {poster ? (
            <img
              src={poster}
              alt={`${title} poster`}
              className="anime-card-poster"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="anime-card-poster" style={{ background: 'var(--bg-elevated)' }} />
          )}
          <div className="anime-card-overlay" aria-hidden="true" />

          {dominant && (
            <span
              className="anime-card-top-badge"
              style={{
                background: dominant.softBg,
                color: dominant.color,
                border: `1px solid ${dominant.border}`,
              }}
            >
              {dominant.pct}% {dominant.shortLabel}
            </span>
          )}

          <div className="anime-card-bottom-meta">
            <span>{metaRight}</span>
            {anime.episodes ? <span>{anime.episodes} ep</span> : null}
          </div>
        </div>

        <div className="anime-card-body">
          <h3 className="anime-card-title">{title}</h3>
          {genres && <p className="anime-card-genres">{genres}</p>}
          <p className="anime-card-verdict-line">
            {dominant ? (
              <>
                <span
                  className="anime-card-verdict-dot"
                  style={{ backgroundColor: dominant.color }}
                  aria-hidden="true"
                />
                <span>
                  {dominant.shortLabel} · {dominant.totalVotes}{' '}
                  {dominant.totalVotes === 1 ? 'vote' : 'votes'}
                </span>
              </>
            ) : (
              <span>No verdicts yet</span>
            )}
          </p>
        </div>
      </Link>

      {footerAction ? <div className="anime-card-actions">{footerAction}</div> : null}
    </article>
  );
}
