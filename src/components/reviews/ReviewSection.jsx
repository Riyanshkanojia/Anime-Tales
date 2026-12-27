import { useEffect, useState } from 'react';
import { AlertTriangle, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { VERDICTS, VERDICT_MAP } from '../../utils/verdicts';
import { formatRelativeDate } from '../../utils/format';
import {
  submitVote,
  upsertReview,
  deleteReview,
  getPreferences,
} from '../../lib/community';
import './ReviewSection.css';

export default function ReviewSection({
  animeId,
  userVote,
  reviews,
  onCommunityChanged,
}) {
  const existingReview = reviews[0] || null;

  const [displayName, setDisplayName] = useState(() => getPreferences().displayName || 'Viewer');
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
      if (existingReview.username) setDisplayName(existingReview.username);
    } else {
      setReviewText('');
      setIsSpoiler(false);
    }
  }, [existingReview]);

  const handleSelectVerdict = async (verdictKey) => {
    setFeedback(null);
    setSavingVote(true);
    try {
      await submitVote(animeId, verdictKey);
      setFeedback({
        type: 'success',
        text: userVote
          ? `Your verdict was updated to ${VERDICT_MAP[verdictKey].label}.`
          : `Verdict saved: ${VERDICT_MAP[verdictKey].label}.`,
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
    setFeedback(null);
    setSavingReview(true);
    try {
      await upsertReview(animeId, reviewText, isSpoiler, displayName);
      setEditing(false);
      setFeedback({
        type: 'success',
        text: existingReview ? 'Your review has been updated.' : 'Your review is saved locally.',
      });
      await onCommunityChanged();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    setFeedback(null);
    setDeletingId(reviewId);
    try {
      await deleteReview(reviewId);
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
            Saved instantly in your browser. Selecting a new verdict updates your existing vote.
          </p>
        </div>

        <div className="verdict-selector-grid" role="group" aria-label="Select your verdict">
          {VERDICTS.map((v) => {
            const active = userVote?.verdict === v.key;
            return (
              <button
                key={v.key}
                type="button"
                className="verdict-choice-btn"
                aria-pressed={active}
                disabled={savingVote}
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

        {(!existingReview || editing) && (
          <form className="review-form" onSubmit={handleReviewSubmit}>
            <div style={{ maxWidth: 260 }}>
              <label htmlFor="review-author" className="sr-only">
                Display name
              </label>
              <input
                id="review-author"
                type="text"
                className="input"
                placeholder="Your display name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={32}
              />
            </div>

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
                    : 'Save Review'}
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

      {/* Saved Reviews List */}
      <section aria-labelledby="community-reviews-heading">
        <div className="reviews-list-header" style={{ marginBottom: '1rem' }}>
          <h3 id="community-reviews-heading" style={{ fontSize: '1.25rem' }}>
            Your Review ({reviews.length})
          </h3>
        </div>

        {reviews.length === 0 ? (
          <div className="state-panel">
            <h3>No review saved yet</h3>
            <p>
              Record your personal take on this anime — saved automatically in your browser.
            </p>
          </div>
        ) : (
          <div className="reviews-list">
            {reviews.map((review) => {
              const verdictMeta = review.verdict ? VERDICT_MAP[review.verdict] : null;
              const isRevealed = revealedIds.has(review.id);

              return (
                <article className="review-card" key={review.id}>
                  <div className="review-card-head">
                    <div className="review-author">
                      <span className="review-avatar" aria-hidden="true">
                        {(review.username || 'V').charAt(0)}
                      </span>
                      <div>
                        <p className="review-author-name">{review.username}</p>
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
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => toggleReveal(review.id)}
                          >
                            <EyeOff size={14} /> Hide
                          </button>
                        </div>
                      )}
                      <p className="review-text">{review.review_text}</p>
                    </>
                  )}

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
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
