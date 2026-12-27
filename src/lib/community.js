import { EMPTY_VERDICT_STATS, normalizeVerdictStats } from '../utils/verdicts';

const STORAGE_KEYS = {
  votes: 'anime_tales_votes_v1',
  reviews: 'anime_tales_reviews_v1',
  lists: 'anime_tales_lists_v1',
  prefs: 'anime_tales_prefs_v1',
};

const LISTENERS = new Set();

function notifyChange() {
  LISTENERS.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore listener errors
    }
  });
}

export function subscribeCommunityChanges(fn) {
  LISTENERS.add(fn);
  return () => LISTENERS.delete(fn);
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  notifyChange();
}

export function getPreferences() {
  return {
    displayName: 'Viewer',
    quality: 'high',
    ...readJson(STORAGE_KEYS.prefs, {}),
  };
}

export function updatePreferences(partial) {
  const current = getPreferences();
  const next = { ...current, ...partial };
  writeJson(STORAGE_KEYS.prefs, next);
  return next;
}

function buildStatsFromVotes(animeId, votesMap) {
  const numericId = Number(animeId);
  const verdict = votesMap[String(numericId)];
  if (!verdict) {
    return { ...EMPTY_VERDICT_STATS, anime_id: numericId };
  }
  return normalizeVerdictStats(
    {
      anime_id: numericId,
      total_votes: 1,
      perfection_count: verdict === 'PERFECTION' ? 1 : 0,
      go_for_it_count: verdict === 'GO_FOR_IT' ? 1 : 0,
      time_pass_count: verdict === 'TIME_PASS' ? 1 : 0,
      skip_count: verdict === 'SKIP' ? 1 : 0,
    },
    numericId
  );
}

export async function getVerdictStats(animeId) {
  const votes = readJson(STORAGE_KEYS.votes, {});
  return buildStatsFromVotes(animeId, votes);
}

export async function getBatchVerdictStats(animeIds) {
  const votes = readJson(STORAGE_KEYS.votes, {});
  const map = new Map();
  for (const id of animeIds || []) {
    const numericId = Number(id);
    if (votes[String(numericId)]) {
      map.set(numericId, buildStatsFromVotes(numericId, votes));
    }
  }
  return map;
}

export async function getTopPerfectionAnime(limit = 12) {
  const votes = readJson(STORAGE_KEYS.votes, {});
  const rows = Object.entries(votes)
    .filter(([, verdict]) => verdict === 'PERFECTION')
    .map(([id]) => buildStatsFromVotes(Number(id), votes));
  return rows.slice(0, limit);
}

export async function getAnimeIdsByVerdict(verdictKey) {
  if (!verdictKey) return [];
  const votes = readJson(STORAGE_KEYS.votes, {});
  return Object.entries(votes)
    .filter(([, v]) => v === verdictKey)
    .map(([id]) => Number(id))
    .filter((n) => Number.isInteger(n) && n > 0);
}

export async function getUserVote(animeId) {
  const votes = readJson(STORAGE_KEYS.votes, {});
  const verdict = votes[String(Number(animeId))];
  if (!verdict) return null;
  return {
    id: `local-vote-${animeId}`,
    verdict,
    updated_at: new Date().toISOString(),
  };
}

export async function submitVote(animeId, verdict) {
  const votes = readJson(STORAGE_KEYS.votes, {});
  votes[String(Number(animeId))] = verdict;
  writeJson(STORAGE_KEYS.votes, votes);
  return {
    id: `local-vote-${animeId}`,
    verdict,
    updated_at: new Date().toISOString(),
  };
}

export async function getReviews(animeId) {
  const all = readJson(STORAGE_KEYS.reviews, []);
  const votes = readJson(STORAGE_KEYS.votes, {});
  const numericId = Number(animeId);
  return all
    .filter((r) => Number(r.anime_id) === numericId)
    .sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at))
    .map((r) => ({
      ...r,
      verdict: votes[String(numericId)] || r.verdict || null,
    }));
}

export async function upsertReview(animeId, reviewText, isSpoiler = false, authorName = null) {
  const trimmed = (reviewText || '').trim();
  if (trimmed.length < 5) {
    throw new Error('Please write at least 5 characters for your review.');
  }
  const prefs = getPreferences();
  const username = (authorName || prefs.displayName || 'Viewer').trim().slice(0, 32) || 'Viewer';
  if (authorName && authorName.trim()) {
    updatePreferences({ displayName: username });
  }

  const all = readJson(STORAGE_KEYS.reviews, []);
  const votes = readJson(STORAGE_KEYS.votes, {});
  const numericId = Number(animeId);
  const now = new Date().toISOString();

  const existingIdx = all.findIndex((r) => Number(r.anime_id) === numericId);
  let record;
  if (existingIdx >= 0) {
    record = {
      ...all[existingIdx],
      username,
      review_text: trimmed,
      is_spoiler: Boolean(isSpoiler),
      verdict: votes[String(numericId)] || all[existingIdx].verdict || null,
      updated_at: now,
    };
    all[existingIdx] = record;
  } else {
    record = {
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      anime_id: numericId,
      username,
      review_text: trimmed,
      is_spoiler: Boolean(isSpoiler),
      verdict: votes[String(numericId)] || null,
      created_at: now,
      updated_at: now,
    };
    all.unshift(record);
  }

  writeJson(STORAGE_KEYS.reviews, all);
  return record;
}

export async function deleteReview(reviewId) {
  const all = readJson(STORAGE_KEYS.reviews, []);
  const next = all.filter((r) => r.id !== reviewId);
  writeJson(STORAGE_KEYS.reviews, next);
}

export async function getUserLists() {
  const list = readJson(STORAGE_KEYS.lists, []);
  return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function getUserListItem(animeId) {
  const list = readJson(STORAGE_KEYS.lists, []);
  return list.find((i) => Number(i.anime_id) === Number(animeId)) || null;
}

export async function setUserListStatus(animeId, listType) {
  const list = readJson(STORAGE_KEYS.lists, []);
  const numericId = Number(animeId);
  const now = new Date().toISOString();
  const idx = list.findIndex((i) => Number(i.anime_id) === numericId);
  const record = {
    id: `list_${numericId}`,
    anime_id: numericId,
    list_type: listType,
    created_at: idx >= 0 ? list[idx].created_at : now,
  };
  if (idx >= 0) {
    list[idx] = record;
  } else {
    list.unshift(record);
  }
  writeJson(STORAGE_KEYS.lists, list);
  return record;
}

export async function removeUserListItem(animeId) {
  const list = readJson(STORAGE_KEYS.lists, []);
  const next = list.filter((i) => Number(i.anime_id) !== Number(animeId));
  writeJson(STORAGE_KEYS.lists, next);
}

export function getSavedListCount() {
  return readJson(STORAGE_KEYS.lists, []).length;
}
