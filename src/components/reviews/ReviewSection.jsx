import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Eye, EyeOff, Info, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { VERDICTS, VERDICT_MAP } from '../../utils/verdicts';
import { formatRelativeDate } from '../../utils/format';
import { submitVote, upsertReview, deleteReview } from '../../lib/community';
import './ReviewSection.css';

export default function ReviewSection({
  animeId,
  userVote,
  reviews,
  onCommunityChanged,
}) {
  const { user, isConfigured } = useAuth();
  const existingReview = user ? reviews.find((r) => r.user_id === user.id) : null;

  const [reviewText, setReviewText] = useState(existingReview?.review_text || '');
  const [isSpoiler, setIsSpoiler] = useState(Boolean(existingReview?.is_spoiler));
  const [revealedIds, setRevealedIds] = useState(() => new Set());
  const [savingVote, setSavingVote] = useState(false);
  const [savingReview, setSavingReview] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (existingReview) {
      setReviewText(existingReview.review_text || '');
      setIsSpoiler(Boolean(existingReview.is_spoiler));
    } else {
      setReviewText('');
      setIsSpoiler(false);
    }
  }, [existingReview?.id, existingReview?.review_text, existingReview?.is_spoiler]);

  const handleSelectVerdict = async (verdictKey) => {
    if (!user || !isConfigured) return;
    setFeedback(null);
    setSavingVote(true);
    try {
      await submitVote(user.id, animeId, verdictKey);
      setFeedback({
        type: 'success',
        text: userVote
          ? `Your verdict was updated to ${VERDICT_MAP[verdictKey].label}.`
          : `Verdict recorded: ${VERDICT_MAP[verdictKey].label}.`,
      });
      await onCommunityChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSavingVote(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user || !isConfigured) return;
    setFeedback(null);
    setSavingReview(true);
    try {
      await upsertReview(user.id, animeId, reviewText, isSpoiler);
      setEditing(false);
      setFeedback({
        type: 'success',
        text: existingReview ? 'Your review has been updated.' : 'Your review is now live.',
      });
      await onCommunityChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!user) return;
    setFeedback(null);
    setDeletingId(reviewId);
    try {
      await deleteReview(user.id, reviewId);
      setReviewText('');
      setIsSpoiler(false);
      setEditing(false);
      setFeedback({ type: 'success', text: 'Your review was deleted.' });
      await onCommunityChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setDeletingId(null);
    }
  };

  const toggleReveal = (id) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="review-section">
      {/* Verdict & Review Composer */}
      <section className="verdict-composer" aria-labelledby="give-verdict-heading">
        <div className="verdict-composer-head">
          <h3 id="give-verdict-heading">
            {userVote ? 'Change Your Verdict' : 'Give Your Verdict'}
          </h3>
          <p>
            One active verdict per story. Selecting a new verdict updates your existing vote.
          </p>
        </div>

        {!isConfigured && (
          <div className="setup-notice" role="status">
            <Info size={18} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Supabase not configured yet.</strong> Live verdicts, reviews, and personal
              lists activate once <code>VITE_SUPABASE_URL</code> and{' '}
              <code>VITE_SUPABASE_ANON_KEY</code> are set in <code>.env</code> and the SQL migration
              is applied.
            </div>
          </div>
        )}

        <div className="verdict-selector-grid" role="group" aria-label="Select your verdict">
          {VERDICTS.map((v) => {
            const active = userVote?.verdict === v.key;
            return (
              <button
                key={v.key}
                type="button"
                className="verdict-choice-btn"
                aria-pressed={active}
                disabled={!user || !isConfigured || savingVote}
                onClick={() => handleSelectVerdict(v.key)}
                style={{
                  borderColor: active ? v.color : undefined,
                  background: active ? v.softBg : undefined,
                }}
              >
                <span className="verdict-choice-label" style={{ color: v.color }}>
                  <span
                    className="verdict-dot"
                    style={{ backgroundColor: v.color }}
                    aria-hidden="true"
                  />
                  {v.label}
                </span>
                <span className="verdict-choice-desc">{v.description}</span>
              </button>
            );
          })}
        </div>

        {!user && isConfigured && (
          <div className="setup-notice">
            <Info size={18} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                Sign in
              </Link>{' '}
              to cast your verdict and share a review with the community.
            </div>
          </div>
        )}

        {user && isConfigured && (!existingReview || editing) && (
          <form className="review-form" onSubmit={handleReviewSubmit}>
            <label htmlFor="review-textarea" className="sr-only">
              Write your review
            </label>
            <textarea
              id="review-textarea"
              className="textarea"
              placeholder="Share what stayed with you — pacing, themes, animation, or why someone should watch or skip it..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              maxLength={2000}
              required
            />
            <div className="review-form-footer">
              <label className="spoiler-checkbox">
                <input
                  type="checkbox"
                  checked={isSpoiler}
                  onChange={(e) => setIsSpoiler(e.target.checked)}
                />
                <span>Contains spoilers</span>
              </label>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {editing && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setEditing(false);
                      setReviewText(existingReview?.review_text || '');
                      setIsSpoiler(Boolean(existingReview?.is_spoiler));
                    }}
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={savingReview || reviewText.trim().length < 5}
                >
                  {savingReview
                    ? 'Saving…'
                    : existingReview
                    ? 'Update Review'
                    : 'Post Review'}
                </button>
              </div>
            </div>
          </form>
        )}

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`form-feedback form-feedback--${feedback.type}`}
          >
            {feedback.text}
          </div>
        )}
      </section>

      {/* Community Reviews List */}
      <section aria-labelledby="community-reviews-heading">
        <div className="reviews-list-header" style={{ marginBottom: '1rem' }}>
          <h3 id="community-reviews-heading" style={{ fontSize: '1.25rem' }}>
            Community Reviews ({reviews.length})
          </h3>
        </div>

        {reviews.length === 0 ? (
          <div className="state-panel">
            <h3>No reviews yet</h3>
            <p>
              Every great tale starts with a first impression. Be the first viewer to share your
              thoughts on this anime.
            </p>
          </div>
        ) : (
          <div className="reviews-list">
            {reviews.map((review) => {
              const verdictMeta = review.verdict ? VERDICT_MAP[review.verdict] : null;
              const isOwn = user && review.user_id === user.id;
              const isRevealed = revealedIds.has(review.id) || isOwn;

              return (
                <article className="review-card" key={review.id}>
                  <div className="review-card-head">
                    <div className="review-author">
                      <span className="review-avatar" aria-hidden="true">
                        {(review.username || 'V').charAt(0)}
                      </span>
                      <div>
                        <p className="review-author-name">
                          {review.username} {isOwn ? '(You)' : ''}
                        </p>
                        <p className="review-timestamp">
                          {formatRelativeDate(review.updated_at || review.created_at)}
                        </p>
                      </div>
                    </div>

                    {verdictMeta && (
                      <span
                        className="review-verdict-badge"
                        style={{
                          background: verdictMeta.softBg,
                          color: verdictMeta.color,
                          border: `1px solid ${verdictMeta.border}`,
                        }}
                      >
                        {verdictMeta.label}
                      </span>
                    )}
                  </div>

                  {review.is_spoiler && !isRevealed ? (
                    <div className="spoiler-gate">
                      <span className="spoiler-gate-text">
                        <AlertTriangle size={16} /> Spoiler warning — review hidden
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => toggleReveal(review.id)}
                      >
                        <Eye size={14} /> Reveal Spoiler
                      </button>
                    </div>
                  ) : (
                    <>
                      {review.is_spoiler && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                          <span className="chip" style={{ color: 'var(--accent)', borderColor: 'rgba(242,166,90,0.35)' }}>
                            <AlertTriangle size={12} /> Spoiler
                          </span>
                          {!isOwn && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => toggleReveal(review.id)}
                            >
                              <EyeOff size={14} /> Hide
                            </button>
                          )}
                        </div>
                      )}
                      <p className="review-text">{review.review_text}</p>
                    </>
                  )}

                  {isOwn && (
                    <div className="review-card-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setEditing(true)}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={deletingId === review.id}
                        onClick={() => handleDeleteReview(review.id)}
                      >
                        <Trash2 size={14} /> {deletingId === review.id ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
