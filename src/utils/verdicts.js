export const VERDICTS = [
  {
    key: 'PERFECTION',
    label: 'PERFECTION',
    shortLabel: 'Perfection',
    color: '#A855F7',
    softBg: 'rgba(168, 85, 247, 0.16)',
    border: 'rgba(168, 85, 247, 0.42)',
    description: 'Unforgettable craft. Essential viewing.',
  },
  {
    key: 'GO_FOR_IT',
    label: 'GO FOR IT',
    shortLabel: 'Go For It',
    color: '#22C55E',
    softBg: 'rgba(34, 197, 94, 0.16)',
    border: 'rgba(34, 197, 94, 0.42)',
    description: 'Strongly recommended and well worth your time.',
  },
  {
    key: 'TIME_PASS',
    label: 'TIME PASS',
    shortLabel: 'Time Pass',
    color: '#EAB308',
    softBg: 'rgba(234, 179, 8, 0.16)',
    border: 'rgba(234, 179, 8, 0.42)',
    description: 'Enjoyable enough, with a few rough edges.',
  },
  {
    key: 'SKIP',
    label: 'SKIP',
    shortLabel: 'Skip',
    color: '#EF4444',
    softBg: 'rgba(239, 68, 68, 0.16)',
    border: 'rgba(239, 68, 68, 0.42)',
    description: 'Hard to recommend. Better stories await.',
  },
];

export const VERDICT_MAP = Object.fromEntries(VERDICTS.map((v) => [v.key, v]));

export const EMPTY_VERDICT_STATS = {
  anime_id: null,
  total_votes: 0,
  perfection_count: 0,
  go_for_it_count: 0,
  time_pass_count: 0,
  skip_count: 0,
  perfection_pct: 0,
  go_for_it_pct: 0,
  time_pass_pct: 0,
  skip_pct: 0,
};

export function normalizeVerdictStats(raw, animeId = null) {
  if (!raw || !raw.total_votes) {
    return { ...EMPTY_VERDICT_STATS, anime_id: animeId };
  }
  const total = Number(raw.total_votes) || 0;
  const counts = {
    PERFECTION: Number(raw.perfection_count) || 0,
    GO_FOR_IT: Number(raw.go_for_it_count) || 0,
    TIME_PASS: Number(raw.time_pass_count) || 0,
    SKIP: Number(raw.skip_count) || 0,
  };
  const pct = (c) => (total > 0 ? Math.round((c / total) * 1000) / 10 : 0);

  return {
    anime_id: raw.anime_id ?? animeId,
    total_votes: total,
    perfection_count: counts.PERFECTION,
    go_for_it_count: counts.GO_FOR_IT,
    time_pass_count: counts.TIME_PASS,
    skip_count: counts.SKIP,
    perfection_pct: raw.perfection_pct != null ? Number(raw.perfection_pct) : pct(counts.PERFECTION),
    go_for_it_pct: raw.go_for_it_pct != null ? Number(raw.go_for_it_pct) : pct(counts.GO_FOR_IT),
    time_pass_pct: raw.time_pass_pct != null ? Number(raw.time_pass_pct) : pct(counts.TIME_PASS),
    skip_pct: raw.skip_pct != null ? Number(raw.skip_pct) : pct(counts.SKIP),
  };
}

export function getDominantVerdict(stats) {
  if (!stats || !stats.total_votes) return null;
  const entries = [
    { key: 'PERFECTION', count: stats.perfection_count, pct: stats.perfection_pct },
    { key: 'GO_FOR_IT', count: stats.go_for_it_count, pct: stats.go_for_it_pct },
    { key: 'TIME_PASS', count: stats.time_pass_count, pct: stats.time_pass_pct },
    { key: 'SKIP', count: stats.skip_count, pct: stats.skip_pct },
  ];
  entries.sort((a, b) => b.count - a.count);
  if (entries[0].count === 0) return null;
  return {
    ...VERDICT_MAP[entries[0].key],
    count: entries[0].count,
    pct: entries[0].pct,
    totalVotes: stats.total_votes,
  };
}

export function getCountAndPct(stats, key) {
  if (!stats || !stats.total_votes) return { count: 0, pct: 0 };
  switch (key) {
    case 'PERFECTION':
      return { count: stats.perfection_count, pct: stats.perfection_pct };
    case 'GO_FOR_IT':
      return { count: stats.go_for_it_count, pct: stats.go_for_it_pct };
    case 'TIME_PASS':
      return { count: stats.time_pass_count, pct: stats.time_pass_pct };
    case 'SKIP':
      return { count: stats.skip_count, pct: stats.skip_pct };
    default:
      return { count: 0, pct: 0 };
  }
}
