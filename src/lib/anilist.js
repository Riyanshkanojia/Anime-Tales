import { getCurrentAnimeSeason } from '../utils/format';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';
const CACHE_PREFIX = 'anime_tales_anilist_v2_';
const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutes

const memoryCache = new Map();

export const REQUIRED_FEATURED_TITLES = [
  'Fullmetal Alchemist: Brotherhood',
  'Shingeki no Kyojin',
  'Death Note',
  'Kimetsu no Yaiba',
  'Jujutsu Kaisen',
  'Sousou no Frieren',
  'Steins;Gate',
  'One Piece',
];

export const ANIME_GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Drama',
  'Fantasy',
  'Horror',
  'Mahou Shoujo',
  'Mecha',
  'Music',
  'Mystery',
  'Psychological',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Thriller',
];

const MEDIA_FIELDS = `
  id
  title {
    romaji
    english
    native
  }
  coverImage {
    extraLarge
    large
    color
  }
  bannerImage
  description(asHtml: false)
  genres
  season
  seasonYear
  episodes
  format
  status
  startDate {
    year
  }
`;

function getCached(key) {
  const fullKey = CACHE_PREFIX + key;
  const inMem = memoryCache.get(fullKey);
  if (inMem && Date.now() - inMem.ts < CACHE_TTL_MS) {
    return inMem.data;
  }
  try {
    const raw = sessionStorage.getItem(fullKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.ts < CACHE_TTL_MS) {
      memoryCache.set(fullKey, parsed);
      return parsed.data;
    }
    sessionStorage.removeItem(fullKey);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
  return null;
}

function setCached(key, data) {
  const fullKey = CACHE_PREFIX + key;
  const payload = { ts: Date.now(), data };
  memoryCache.set(fullKey, payload);
  try {
    sessionStorage.setItem(fullKey, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

async function graphqlRequest(query, variables = {}, cacheKey = null, signal = undefined) {
  if (cacheKey) {
    const hit = getCached(cacheKey);
    if (hit !== null) return hit;
  }

  let response;
  try {
    response = await fetch(ANILIST_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query, variables }),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Unable to reach AniList. Please check your connection and try again.');
  }

  if (response.status === 429) {
    throw new Error('AniList rate limit reached. Please wait a moment and retry.');
  }

  if (!response.ok) {
    throw new Error(`AniList returned an unexpected error (HTTP ${response.status}).`);
  }

  const json = await response.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0].message || 'AniList query failed.');
  }

  if (cacheKey && json.data) {
    setCached(cacheKey, json.data);
  }

  return json.data;
}

function normalizeMedia(media) {
  if (!media) return null;
  return {
    ...media,
    year: media.seasonYear || media.startDate?.year || null,
  };
}

/**
 * Resolves the 8 signature anime via AniList search queries.
 * Uses a single batched aliased GraphQL query to avoid unnecessary API requests.
 */
export async function fetchFeaturedAnime(signal) {
  const cacheKey = 'featured_required_8';
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const aliases = REQUIRED_FEATURED_TITLES.map(
    (title, idx) => `
      item_${idx}: Media(search: ${JSON.stringify(title)}, type: ANIME, format: TV, sort: [POPULARITY_DESC]) {
        ${MEDIA_FIELDS}
      }
    `
  ).join('\n');

  const query = `query FeaturedAnime { ${aliases} }`;
  const data = await graphqlRequest(query, {}, null, signal);

  const seen = new Set();
  const list = REQUIRED_FEATURED_TITLES.map((_, idx) => normalizeMedia(data?.[`item_${idx}`]))
    .filter((item) => {
      if (!item || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });

  if (list.length > 0) {
    setCached(cacheKey, list);
  }
  return list;
}

export async function fetchTrendingAnime({ page = 1, perPage = 12 } = {}, signal) {
  const cacheKey = `trending_${page}_${perPage}`;
  const query = `
    query TrendingAnime($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          total
          currentPage
          lastPage
          hasNextPage
        }
        media(type: ANIME, sort: [TRENDING_DESC, POPULARITY_DESC], isAdult: false) {
          ${MEDIA_FIELDS}
        }
      }
    }
  `;
  const data = await graphqlRequest(query, { page, perPage }, cacheKey, signal);
  return {
    pageInfo: data?.Page?.pageInfo || { hasNextPage: false, currentPage: page, lastPage: 1 },
    media: (data?.Page?.media || []).map(normalizeMedia).filter(Boolean),
  };
}

export async function fetchSeasonalAnime({ page = 1, perPage = 12 } = {}, signal) {
  const { season, year } = getCurrentAnimeSeason();
  const cacheKey = `seasonal_${season}_${year}_${page}_${perPage}`;
  const query = `
    query SeasonalAnime($page: Int, $perPage: Int, $season: MediaSeason, $seasonYear: Int) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          total
          currentPage
          lastPage
          hasNextPage
        }
        media(
          type: ANIME
          season: $season
          seasonYear: $seasonYear
          sort: [POPULARITY_DESC]
          isAdult: false
        ) {
          ${MEDIA_FIELDS}
        }
      }
    }
  `;
  const data = await graphqlRequest(query, { page, perPage, season, seasonYear: year }, cacheKey, signal);
  return {
    season,
    year,
    pageInfo: data?.Page?.pageInfo || { hasNextPage: false, currentPage: page, lastPage: 1 },
    media: (data?.Page?.media || []).map(normalizeMedia).filter(Boolean),
  };
}

export async function fetchAnimeById(id, signal) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new Error('Invalid anime ID.');
  }
  const cacheKey = `detail_${numericId}`;
  const query = `
    query AnimeDetail($id: Int) {
      Media(id: $id, type: ANIME) {
        ${MEDIA_FIELDS}
        studios(isMain: true) {
          nodes {
            id
            name
          }
        }
        nextAiringEpisode {
          episode
          airingAt
        }
      }
    }
  `;
  const data = await graphqlRequest(query, { id: numericId }, cacheKey, signal);
  if (!data?.Media) {
    throw new Error('Anime not found on AniList.');
  }
  return normalizeMedia(data.Media);
}

export async function fetchAnimeByIds(ids, signal) {
  const uniqueIds = [...new Set((ids || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (uniqueIds.length === 0) return [];
  const cacheKey = `by_ids_${uniqueIds.sort((a, b) => a - b).join(',')}`;
  const query = `
    query AnimeByIds($ids: [Int], $perPage: Int) {
      Page(page: 1, perPage: $perPage) {
        media(id_in: $ids, type: ANIME) {
          ${MEDIA_FIELDS}
        }
      }
    }
  `;
  const data = await graphqlRequest(
    query,
    { ids: uniqueIds, perPage: Math.min(uniqueIds.length, 50) },
    cacheKey,
    signal
  );
  const byId = new Map((data?.Page?.media || []).map((m) => [m.id, normalizeMedia(m)]));
  return uniqueIds.map((id) => byId.get(id)).filter(Boolean);
}

export async function browseAnime(
  { search = '', genre = '', year = '', sort = 'POPULARITY_DESC', page = 1, perPage = 20, ids = null } = {},
  signal
) {
  const cleanSearch = search.trim();
  const cleanGenre = genre.trim();
  const numericYear = year ? Number(year) : null;
  const sortList = cleanSearch && sort === 'POPULARITY_DESC' ? ['SEARCH_MATCH', 'POPULARITY_DESC'] : [sort];

  const variables = {
    page,
    perPage,
    sort: sortList,
  };
  if (cleanSearch) variables.search = cleanSearch;
  if (cleanGenre) variables.genre = cleanGenre;
  if (numericYear) variables.seasonYear = numericYear;
  if (Array.isArray(ids)) variables.idIn = ids.length ? ids : [-1];

  const cacheKey = `browse_${JSON.stringify(variables)}`;
  const query = `
    query BrowseAnime(
      $page: Int
      $perPage: Int
      $search: String
      $genre: String
      $seasonYear: Int
      $sort: [MediaSort]
      $idIn: [Int]
    ) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          total
          currentPage
          lastPage
          hasNextPage
        }
        media(
          type: ANIME
          isAdult: false
          search: $search
          genre: $genre
          seasonYear: $seasonYear
          sort: $sort
          id_in: $idIn
        ) {
          ${MEDIA_FIELDS}
        }
      }
    }
  `;

  const data = await graphqlRequest(query, variables, cacheKey, signal);
  return {
    pageInfo: data?.Page?.pageInfo || { total: 0, currentPage: page, lastPage: 1, hasNextPage: false },
    media: (data?.Page?.media || []).map(normalizeMedia).filter(Boolean),
  };
}
