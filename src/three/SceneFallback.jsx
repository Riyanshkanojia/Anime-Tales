import { getAnimeTitle } from '../utils/format';
import './SceneFallback.css';

export default function SceneFallback({ animeList = [], activeIndex = 0, onSelect }) {
  if (!animeList.length) return null;

  return (
    <div className="scene-fallback" role="listbox" aria-label="Featured anime posters">
      {animeList.map((anime, index) => {
        const active = index === activeIndex;
        const poster = anime.coverImage?.extraLarge || anime.coverImage?.large;
        return (
          <button
            key={anime.id}
            type="button"
            role="option"
            aria-selected={active}
            className={`fallback-card ${active ? 'fallback-card--active' : ''}`}
            onClick={() => onSelect?.(index)}
          >
            {poster ? (
              <img src={poster} alt={`${getAnimeTitle(anime)} poster`} loading="eager" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
