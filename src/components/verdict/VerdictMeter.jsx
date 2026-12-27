import { motion } from 'motion/react';
import { MessageSquareQuote } from 'lucide-react';
import { VERDICTS, getCountAndPct } from '../../utils/verdicts';
import './VerdictMeter.css';

export default function VerdictMeter({ stats, userVerdict = null, loading = false }) {
  const totalVotes = stats?.total_votes || 0;

  return (
    <section className="verdict-meter" aria-labelledby="community-verdict-heading">
      <div className="verdict-meter-head">
        <div>
          <h2 id="community-verdict-heading" className="verdict-meter-title">
            Community Verdict
          </h2>
          <p className="verdict-meter-sub">
            Four honest verdicts. No stars. No inflated decimal scores.
          </p>
        </div>
        <span className="verdict-total-pill" aria-live="polite">
          {loading ? 'Loading…' : `${totalVotes} ${totalVotes === 1 ? 'vote' : 'votes'}`}
        </span>
      </div>

      <div className="verdict-rows" role="list">
        {VERDICTS.map((verdict) => {
          const { count, pct } = getCountAndPct(stats, verdict.key);
          const isUserChoice = userVerdict === verdict.key;

          return (
            <div className="verdict-row" role="listitem" key={verdict.key}>
              <div className="verdict-row-head">
                <span className="verdict-label-wrap" style={{ color: verdict.color }}>
                  <span
                    className="verdict-dot"
                    style={{ backgroundColor: verdict.color }}
                    aria-hidden="true"
                  />
                  <span>{verdict.label}</span>
                  {isUserChoice && <span className="verdict-you-badge">Your verdict</span>}
                </span>

                <span className="verdict-stats-text">
                  <span className="verdict-pct">{pct.toFixed(totalVotes > 0 && pct % 1 !== 0 ? 1 : 0)}%</span>
                  <span className="verdict-count">
                    ({count} {count === 1 ? 'vote' : 'votes'})
                  </span>
                </span>
              </div>

              <div
                className="verdict-track"
                role="progressbar"
                aria-label={`${verdict.label} percentage`}
                aria-valuenow={Math.round(pct)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <motion.div
                  className="verdict-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    backgroundColor: verdict.color,
                    boxShadow: pct > 0 ? `0 0 18px ${verdict.softBg}` : 'none',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {!loading && totalVotes === 0 && (
        <div className="verdict-empty-banner">
          <MessageSquareQuote size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <span>Be the first to give your verdict.</span>
        </div>
      )}
    </section>
  );
}
