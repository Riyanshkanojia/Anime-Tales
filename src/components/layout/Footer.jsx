import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand" aria-label="Anime-tales">
              <span>
                Anime<span className="brand-accent">-tales</span>
              </span>
            </Link>
            <p className="footer-tagline">
              Every story deserves a verdict. A cinematic anime discovery and community review
              platform built around four honest verdicts — no star scores, no filler.
            </p>
          </div>

          <div>
            <h2 className="footer-heading">Explore</h2>
            <ul className="footer-list">
              <li>
                <Link className="footer-link" to="/">
                  Home
                </Link>
              </li>
              <li>
                <Link className="footer-link" to="/browse">
                  Browse Anime
                </Link>
              </li>
              <li>
                <Link className="footer-link" to="/browse?sort=TRENDING_DESC">
                  Trending Now
                </Link>
              </li>
              <li>
                <Link className="footer-link" to="/my-list">
                  My List
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer-heading">Community</h2>
            <ul className="footer-list">
              <li>
                <Link className="footer-link" to="/browse?verdict=PERFECTION">
                  Perfection Picks
                </Link>
              </li>
              <li>
                <Link className="footer-link" to="/browse?verdict=GO_FOR_IT">
                  Go For It
                </Link>
              </li>
              <li>
                <Link className="footer-link" to="/login">
                  Sign In / Join
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer-heading">Information</h2>
            <ul className="footer-list">
              <li>
                <a
                  className="footer-link"
                  href="https://anilist.co"
                  target="_blank"
                  rel="noreferrer"
                >
                  Data by AniList API
                </a>
              </li>
              <li>
                <Link className="footer-link" to="/privacy">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link className="footer-link" to="/terms">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {year} Anime-tales. All rights reserved.</p>
          <p className="footer-attribution">
            Anime metadata, posters, and banners provided by{' '}
            <a href="https://anilist.co" target="_blank" rel="noreferrer">
              AniList
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
