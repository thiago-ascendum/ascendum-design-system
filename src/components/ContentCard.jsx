import { useId } from 'react';
import PropTypes from 'prop-types';
import { Badge } from './Badge.jsx';
import './ContentCard.css';

const TITLE = 'A network of networks';
const TEXT = 'A care network needed one place for its members to share what works. We built it with them.';
const LINK_LABEL = 'View case study';
const TAGS = ['Healthcare', 'Digital solutions'];

/**
 * A card that links to one piece of content: a case study or a news article. Media on top, optional tags, a title,
 * a short summary and a link. The whole card is the link, so never put a button or a second link inside it.
 * The media is the children (an img with alt text); without children the card shows the Figma placeholder.
 * Props mirror the Figma component: Title, Text, Link label, Tags, State. Hover and Focus come from the browser.
 */
export function ContentCard({ title = TITLE, text = TEXT, linkLabel = LINK_LABEL, tags = true, state = 'default', href, onClick, children }) {
  const titleId = useId();
  const labels = Array.isArray(tags) ? tags : tags ? TAGS : [];
  return (
    <article className={`ds-content-card ds-content-card--${state}`}>
      {children ? <div className="ds-content-card__media">{children}</div> : <div className="ds-content-card__media ds-content-card__media--empty" aria-hidden="true" />}
      <div className="ds-content-card__body">
        {labels.length ? (
          <ul className="ds-content-card__tags">
            {labels.map((label) => <li key={label}><Badge label={label} /></li>)}
          </ul>
        ) : null}
        <h3 className="ds-content-card__title" id={titleId}>{title}</h3>
        <p className="ds-content-card__text">{text}</p>
        {href ? (
        <a className="ds-content-card__link" href={href} onClick={onClick} aria-describedby={titleId}>
          <span className="ds-content-card__link-label">{linkLabel}</span>
          <svg className="ds-content-card__arrow" viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true" focusable="false">
          <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="2" />
        </svg>
        </a>
        ) : null}
      </div>
    </article>
  );
}

ContentCard.propTypes = {
  /** Figma: Title. Up to two lines. */
  title: PropTypes.string,
  /** Figma: Text. The summary, up to three lines. */
  text: PropTypes.string,
  /** Figma: Link label. Says where the card goes. */
  linkLabel: PropTypes.string,
  /** Figma: Tags. true shows the tags of the Figma component; a list of words shows those tags; false hides the row. */
  tags: PropTypes.oneOfType([PropTypes.bool, PropTypes.arrayOf(PropTypes.string)]),
  /** Figma: State. Only Default is set by a person; Hover and Focus come from the browser. */
  state: PropTypes.oneOf(['default']),
  href: PropTypes.string,
  onClick: PropTypes.func,
  /** The media: one img with alt text. It is cropped to 16 by 9. */
  children: PropTypes.node,
};
