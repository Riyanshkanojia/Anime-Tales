export function stripHtml(raw) {
  if (!raw) return '';
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function getAnimeTitle(anime) {
  if (!anime) return 'Untitled';
  return anime.title?.english || anime.title?.romaji || anime.title?.native || 'Untitled';
}

export function formatSeason(season, year) {
  if (!season && !year) return 'TBA';
  const label = season ? season.charAt(0) + season.slice(1).toLowerCase() : '';
  return [label, year].filter(Boolean).join(' ');
}

export function formatStatus(status) {
  if (!status) return 'Unknown';
  const map = {
    FINISHED: 'Finished',
    RELEASING: 'Airing',
    NOT_YET_RELEASED: 'Upcoming',
    CANCELLED: 'Cancelled',
    HIATUS: 'On Hiatus',
  };
  return map[status] || status.replace(/_/g, ' ');
}

export function formatFormat(format) {
  if (!format) return 'Anime';
  const map = {
    TV: 'TV Series',
    TV_SHORT: 'TV Short',
    MOVIE: 'Movie',
    SPECIAL: 'Special',
    OVA: 'OVA',
    ONA: 'ONA',
    MUSIC: 'Music',
  };
  return map[format] || format;
}

export function formatEpisodes(episodes, format) {
  if (!episodes) {
    return format === 'MOVIE' ? '1 film' : 'Ongoing';
  }
  return episodes === 1 ? '1 episode' : `${episodes} episodes`;
}

export function formatRelativeDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getCurrentAnimeSeason(date = new Date()) {
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  let season = 'WINTER';
  if (month >= 4 && month <= 6) season = 'SPRING';
  else if (month >= 7 && month <= 9) season = 'SUMMER';
  else if (month >= 10 && month <= 12) season = 'FALL';
  return { season, year };
}
