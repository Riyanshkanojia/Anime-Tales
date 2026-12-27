import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CheckCircle2, LogOut, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { fetchAnimeByIds } from '../lib/anilist';
import {
  getUserLists,
  getBatchVerdictStats,
  setUserListStatus,
  removeUserListItem,
} from '../lib/community';
import AnimeCard from '../components/anime/AnimeCard';
import AnimeCardSkeleton from '../components/anime/AnimeCardSkeleton';
import './MyList.css';

export default function MyList() {
  useDocumentTitle('My List', 'Manage your personal anime Watchlist and Watched collection on Anime-tales.');

  const { user, profile, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState('watchlist');
  const [items, setItems] = useState([]);
  const [animeMap, setAnimeMap] = useState(() => new Map());
  const [verdictMap, setVerdictMap] = useState(() => new Map());
  const [loading, setLoading] = useState(true);

  const loadLists = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const listRows = await getUserLists(user.id);
      setItems(listRows);
      const ids = listRows.map((r) => r.anime_id);
      if (ids.length > 0) {
        const [media, stats] = await Promise.all([
          fetchAnimeByIds(ids),
          getBatchVerdictStats(ids),
        ]);
        setAnimeMap(new Map(media.map((m) => [m.id, m])));
        setVerdictMap(stats);
      } else {
        setAnimeMap(new Map());
        setVerdictMap(new Map());
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadLists();
  }, [loadLists]);

  const handleMove = async (animeId, nextType) => {
    if (!user) return;
    await setUserListStatus(user.id, animeId, nextType);
    setItems((prev) =>
      prev.map((row) => (row.anime_id === animeId ? { ...row, list_type: nextType } : row))
    );
  };

  const handleRemove = async (animeId) => {
    if (!user) return;
    await removeUserListItem(user.id, animeId);
    setItems((prev) => prev.filter((row) => row.anime_id !== animeId));
  };

  const watchlistItems = items.filter((i) => i.list_type === 'watchlist');
  const watchedItems = items.filter((i) => i.list_type === 'watched');
  const visible = activeTab === 'watchlist' ? watchlistItems : watchedItems;

  return (
    <div className="page-shell container">
      <div className="mylist-header">
        <div>
          <p className="section-eyebrow">{profile?.username || user?.email}</p>
          <h1 className="browse-title">My List</h1>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => signOut().catch(() => {})}
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      <div className="mylist-tabs" role="tablist" aria-label="List categories">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'watchlist'}
          className={`mylist-tab ${activeTab === 'watchlist' ? 'mylist-tab--active' : ''}`}
          onClick={() => setActiveTab('watchlist')}
        >
          Watchlist ({watchlistItems.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'watched'}
          className={`mylist-tab ${activeTab === 'watched' ? 'mylist-tab--active' : ''}`}
          onClick={() => setActiveTab('watched')}
        >
          Watched ({watchedItems.length})
        </button>
      </div>

      {loading ? (
        <div className="anime-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <AnimeCardSkeleton key={i} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="state-panel">
          <span className="state-panel-icon">
            {activeTab === 'watchlist' ? <Bookmark size={22} /> : <CheckCircle2 size={22} />}
          </span>
          <h3>
            {activeTab === 'watchlist' ? 'Your watchlist is empty' : 'Nothing marked watched yet'}
          </h3>
          <p>
            {activeTab === 'watchlist'
              ? 'Save anime you plan to watch next and track your journey.'
              : 'Mark finished series as watched and give them your honest verdict.'}
          </p>
          <Link to="/browse" className="btn btn-primary btn-sm">
            Browse Anime
          </Link>
        </div>
      ) : (
        <div className="anime-grid">
          {visible.map((row) => {
            const anime = animeMap.get(row.anime_id);
            if (!anime) return null;
            const targetType = activeTab === 'watchlist' ? 'watched' : 'watchlist';
            return (
              <AnimeCard
                key={row.id}
                anime={anime}
                verdictStats={verdictMap.get(anime.id)}
                footerAction={
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, paddingInline: '0.5rem', fontSize: '0.74rem' }}
                      onClick={() => handleMove(anime.id, targetType)}
                    >
                      {targetType === 'watched' ? 'Mark Watched' : 'Move to Watchlist'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      aria-label="Remove from list"
                      onClick={() => handleRemove(anime.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
