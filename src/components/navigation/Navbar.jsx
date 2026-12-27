import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Search, X, LogOut, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/browse', label: 'Browse' },
  { to: '/my-list', label: 'My List' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/browse?q=${encodeURIComponent(trimmed)}` : '/browse');
    setDrawerOpen(false);
  };

  const displayName = profile?.username || user?.email?.split('@')[0] || 'Profile';

  return (
    <>
      <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
        <div className="container navbar-inner">
          <Link to="/" className="brand" aria-label="Anime-tales Home">
            <span className="brand-mark" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M4 20L12 4L20 20H16.2L12 11.4L7.8 20H4Z" fill="#F5F3EF" />
                <path d="M8.6 16H15.4L14.2 18.8H9.8L8.6 16Z" fill="#F2A65A" />
              </svg>
            </span>
            <span>
              Anime<span className="brand-accent">-tales</span>
            </span>
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`}
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-underline"
                        className="nav-underline"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="nav-actions">
            <form className="nav-search-form" onSubmit={handleSearch} role="search">
              <Search size={15} className="nav-search-icon" aria-hidden="true" />
              <label htmlFor="nav-search" className="sr-only">
                Search anime
              </label>
              <input
                id="nav-search"
                type="search"
                className="nav-search-input"
                placeholder="Search anime..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </form>

            {user ? (
              <Link to="/my-list" className="nav-profile-btn" title={`Signed in as ${displayName}`}>
                <span className="nav-avatar" aria-hidden="true">
                  {displayName.charAt(0)}
                </span>
                <span>{displayName}</span>
              </Link>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">
                Sign In
              </Link>
            )}

            <button
              type="button"
              className="nav-menu-toggle"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              className="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              className="drawer-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            >
              <div className="drawer-head">
                <span className="brand">
                  Anime<span className="brand-accent">-tales</span>
                </span>
                <button
                  type="button"
                  className="nav-menu-toggle"
                  style={{ display: 'inline-flex' }}
                  aria-label="Close navigation menu"
                  onClick={() => setDrawerOpen(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSearch} role="search">
                <label htmlFor="mobile-search" className="sr-only">
                  Search anime
                </label>
                <input
                  id="mobile-search"
                  type="search"
                  className="input"
                  placeholder="Search anime titles..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </form>

              <nav className="drawer-links" aria-label="Mobile links">
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `drawer-link ${isActive ? 'drawer-link--active' : ''}`}
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>

              <div className="drawer-footer">
                {user ? (
                  <>
                    <div className="chip" style={{ justifyContent: 'center', padding: '0.5rem 0.9rem' }}>
                      <User size={14} /> {displayName}
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        signOut().catch(() => {});
                        setDrawerOpen(false);
                      }}
                    >
                      <LogOut size={16} /> Sign Out
                    </button>
                  </>
                ) : (
                  <Link to="/login" className="btn btn-primary">
                    Sign In / Create Account
                  </Link>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
