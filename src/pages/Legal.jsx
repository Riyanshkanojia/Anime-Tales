import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function PrivacyPage() {
  useDocumentTitle('Privacy Policy');
  return (
    <div className="page-shell container section" style={{ maxWidth: 780 }}>
      <p className="section-eyebrow">Legal</p>
      <h1 className="browse-title" style={{ marginBottom: '1.25rem' }}>
        Privacy Policy
      </h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', color: 'var(--text-secondary)' }}>
        <p>
          Anime-tales stores only the data necessary to power your community profile, anime
          verdicts, written reviews, and personal Watchlist / Watched collections via Supabase.
        </p>
        <p>
          Public anime metadata, posters, and banners are fetched live from the AniList GraphQL
          API. Anime-tales does not sell personal information or track your viewing outside the
          platform.
        </p>
        <p>
          You can edit or delete your reviews and manage your lists at any time from your account.
        </p>
        <div style={{ marginTop: '0.75rem' }}>
          <Link to="/" className="btn btn-secondary btn-sm">
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  useDocumentTitle('Terms of Service');
  return (
    <div className="page-shell container section" style={{ maxWidth: 780 }}>
      <p className="section-eyebrow">Legal</p>
      <h1 className="browse-title" style={{ marginBottom: '1.25rem' }}>
        Terms of Service
      </h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', color: 'var(--text-secondary)' }}>
        <p>
          Anime-tales is a community discovery and review platform. By posting reviews or verdicts,
          you agree to keep discussions respectful and mark plot-sensitive reviews with the spoiler
          warning toggle.
        </p>
        <p>
          Each account is limited to one active verdict per anime; submitting a new verdict updates
          your previous choice. All anime titles, artwork, and synopses belong to their respective
          rights holders and are sourced via AniList.
        </p>
        <div style={{ marginTop: '0.75rem' }}>
          <Link to="/" className="btn btn-secondary btn-sm">
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
