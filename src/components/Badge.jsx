import PropTypes from 'prop-types';
import './Badge.css';

/**
 * Small status pill. Use it to show the state of an item in a table or list.
 * Do not use it for actions or for decoration.
 */
const symbols = {
  neutral: 'M1 7h12', success: 'M1 7l4 4 8-9', info: 'M7 1v1M5 5h2v7M5 12h4',
  warning: 'M7 1L13 13H1ZM7 5v3M7 10v1', error: 'M2 2l10 10M12 2L2 12',
};

export function Badge({ label, statusIcon = false, tone = 'neutral', dot = false }) {
  return (
    <span className={`ds-badge ds-badge--${tone}`}>
      {statusIcon ? (
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d={symbols[tone]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : dot ? <span className="ds-badge__dot" aria-hidden="true" /> : null}
      <span className="ds-badge__label">{label}</span>
    </span>
  );
}

Badge.propTypes = {
  /** One or two words, sentence case. */
  label: PropTypes.string.isRequired,
  /** Neutral: nothing to flag. Success: done or healthy. Info: in progress. Warning: needs attention soon. Error: blocked or failed. */
  tone: PropTypes.oneOf(['neutral', 'success', 'info', 'warning', 'error']),
  /** Repeats the colour as a dot, for people who cannot tell the tones apart. */
  statusIcon: PropTypes.bool,
  dot: PropTypes.bool,
};
