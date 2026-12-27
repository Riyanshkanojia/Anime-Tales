import { supabase, isSupabaseConfigured } from './supabase';
import { EMPTY_VERDICT_STATS, normalizeVerdictStats } from '../utils/verdicts';

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Community features require Supabase configuration. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
    );
  }
  return supabase;
}

/**
 * Fetch database-backed verdict stats for a single anime.
 * Never fabricates votes; returns zeros when unconfigured or no votes exist.
 */
export async function getVerdictStats(animeId) {
  const numericId = Number(animeId);
  if (!isSupabaseConfigured || !supabase || !numericId) {
    return { ...EMPTY_VERDICT_STATS, anime_id: numericId || null };
  }

  const { data, error } = await supabase.rpc('get_anime_verdict_stats', {
    p_anime_id: numericId,
  });

  if (error) {
    console.warn('Unable to fetch verdict stats:', error.message);
    return { ...EMPTY_VERDICT_STATS, anime_id: numericId };
  }

  const row = Array.isArray(data) ? data[0] : data;
  return normalizeVerdictStats(row, numericId);
}

/**
 * Batch fetch database-backed verdict stats for multiple anime IDs.
 * Returns a Map<number, VerdictStats>.
 */
export async function getBatchVerdictStats(animeIds) {
  const map = new Map();
  const ids = [...new Set((animeIds || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (!isSupabaseConfigured || !supabase || ids.length === 0) {
    return map;
  }

  const { data, error } = await supabase.rpc('get_batch_verdict_stats', {
    p_anime_ids: ids,
  });

  if (error) {
    console.warn('Unable to fetch batch verdict stats:', error.message);
    return map;
  }

  for (const row of data || []) {
    map.set(row.anime_id, normalizeVerdictStats(row, row.anime_id));
  }
  return map;
}

/**
 * Fetch anime ranked by actual database Perfection percentage.
 * Returns [] when there are zero votes or Supabase is not configured.
 */
export async function getTopPerfectionAnime(limit = 12) {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  const { data, error } = await supabase.rpc('get_top_perfection_anime', {
    p_limit: limit,
  });

  if (error) {
    console.warn('Unable to fetch top perfection anime:', error.message);
    return [];
  }

  return (data || []).map((row) => normalizeVerdictStats(row, row.anime_id));
}

/**
 * Fetch anime IDs that have a specific dominant verdict in the database.
 */
export async function getAnimeIdsByVerdict(verdictKey) {
  if (!isSupabaseConfigured || !supabase || !verdictKey) {
    return [];
  }

  const { data, error } = await supabase
    .from('anime_verdict_stats')
    .select('anime_id, total_votes, perfection_count, go_for_it_count, time_pass_count, skip_count');

  if (error) {
    console.warn('Unable to filter by verdict:', error.message);
    return [];
  }

  return (data || [])
    .filter((row) => {
      if (!row.total_votes) return false;
      const counts = {
        PERFECTION: row.perfection_count || 0,
        GO_FOR_IT: row.go_for_it_count || 0,
        TIME_PASS: row.time_pass_count || 0,
        SKIP: row.skip_count || 0,
      };
      const maxCount = Math.max(...Object.values(counts));
      return maxCount > 0 && counts[verdictKey] === maxCount;
    })
    .map((row) => row.anime_id);
}

/**
 * Get the current authenticated user's verdict for an anime.
 */
export async function getUserVote(userId, animeId) {
  if (!isSupabaseConfigured || !supabase || !userId || !animeId) return null;

  const { data, error } = await supabase
    .from('anime_votes')
    .select('id, verdict, updated_at')
    .eq('user_id', userId)
    .eq('anime_id', Number(animeId))
    .maybeSingle();

  if (error) {
    console.warn('Unable to fetch user vote:', error.message);
    return null;
  }
  return data;
}

/**
 * Upsert a user's verdict (one vote per user per anime enforced by DB UNIQUE constraint).
 */
export async function submitVote(userId, animeId, verdict) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('anime_votes')
    .upsert(
      {
        user_id: userId,
        anime_id: Number(animeId),
        verdict,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,anime_id' }
    )
    .select('id, verdict, updated_at')
    .single();

  if (error) throw new Error(error.message || 'Could not save your verdict.');
  return data;
}

/**
 * Fetch public reviews for an anime along with author usernames and their verdict.
 */
export async function getReviews(animeId) {
  if (!isSupabaseConfigured || !supabase || !animeId) return [];

  const { data: reviewRows, error } = await supabase
    .from('reviews')
    .select(`
      id,
      user_id,
      anime_id,
      review_text,
      is_spoiler,
      created_at,
      updated_at,
      profiles (
        username,
        avatar_url
      )
    `)
    .eq('anime_id', Number(animeId))
    .order('created_at', { ascending: false });

  if (error) {
    console.warn('Unable to fetch reviews:', error.message);
    return [];
  }

  if (!reviewRows?.length) return [];

  const userIds = [...new Set(reviewRows.map((r) => r.user_id))];
  const { data: voteRows } = await supabase
    .from('anime_votes')
    .select('user_id, verdict')
    .eq('anime_id', Number(animeId))
    .in('user_id', userIds);

  const voteByUser = new Map((voteRows || []).map((v) => [v.user_id, v.verdict]));

  return reviewRows.map((row) => ({
    ...row,
    username: row.profiles?.username || 'Community Member',
    avatar_url: row.profiles?.avatar_url || null,
    verdict: voteByUser.get(row.user_id) || null,
  }));
}

export async function upsertReview(userId, animeId, reviewText, isSpoiler = false) {
  const client = requireSupabase();
  const trimmed = reviewText.trim();
  if (trimmed.length < 5) {
    throw new Error('Please write at least 5 characters for your review.');
  }

  const { data, error } = await client
    .from('reviews')
    .upsert(
      {
        user_id: userId,
        anime_id: Number(animeId),
        review_text: trimmed,
        is_spoiler: Boolean(isSpoiler),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,anime_id' }
    )
    .select('*')
    .single();

  if (error) throw new Error(error.message || 'Could not save your review.');
  return data;
}

export async function deleteReview(userId, reviewId) {
  const client = requireSupabase();
  const { error } = await client
    .from('reviews')
    .delete()
    .eq('id', reviewId)
    .eq('user_id', userId);

  if (error) throw new Error(error.message || 'Could not delete your review.');
}

/**
 * User lists (Watchlist & Watched)
 */
export async function getUserLists(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return [];

  const { data, error } = await supabase
    .from('user_lists')
    .select('id, anime_id, list_type, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.warn('Unable to fetch user lists:', error.message);
    return [];
  }
  return data || [];
}

export async function getUserListItem(userId, animeId) {
  if (!isSupabaseConfigured || !supabase || !userId || !animeId) return null;

  const { data, error } = await supabase
    .from('user_lists')
    .select('id, anime_id, list_type, created_at')
    .eq('user_id', userId)
    .eq('anime_id', Number(animeId))
    .maybeSingle();

  if (error) {
    console.warn('Unable to fetch list item:', error.message);
    return null;
  }
  return data;
}

export async function setUserListStatus(userId, animeId, listType) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('user_lists')
    .upsert(
      {
        user_id: userId,
        anime_id: Number(animeId),
        list_type: listType,
      },
      { onConflict: 'user_id,anime_id' }
    )
    .select('id, anime_id, list_type, created_at')
    .single();

  if (error) throw new Error(error.message || 'Could not update your list.');
  return data;
}

export async function removeUserListItem(userId, animeId) {
  const client = requireSupabase();
  const { error } = await client
    .from('user_lists')
    .delete()
    .eq('user_id', userId)
    .eq('anime_id', Number(animeId));

  if (error) throw new Error(error.message || 'Could not remove anime from your list.');
}
