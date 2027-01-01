import PropTypes from 'prop-types';
import './SectionQuote.css';

/**
 * Pull quote with attribution. Use it once per page to give weight to a real person's words.
 * The 2px rule beside the attribution is a border. On a dark band, set data-context="inverted" on a parent.
 * Children replace the attribution (author and role). Props mirror the Figma component: Quote, Size.
 */
const DEFAULT_ROLE = 'Head of Product, Northwind';
export function SectionQuote({ author = 'Amara Bello', role = DEFAULT_ROLE, quote = '“They didn’t just build what we asked for.”', size = 'h1', children }) {
  return (
    <figure className={`ds-section-quote ds-section-quote--${size}`}>
      <blockquote className="ds-section-quote__quote">{quote}</blockquote>
      <figcaption className="ds-section-quote__attribution">
        {children || (
          <>
            <span className="ds-section-quote__author">{author}</span>
            {role && <span className="ds-section-quote__role">{role}</span>}
          </>
        )}
      </figcaption>
    </figure>
  );
}

SectionQuote.propTypes = {
  author: PropTypes.string,
  role: PropTypes.string,
  /** Figma: Quote. The words, in two sentences at most. */
  quote: PropTypes.string,
  /** Figma: Size. H1 is Display size, H2 is smaller. */
  size: PropTypes.oneOf(['h1', 'h2']),
  /** Attribution content: the author and the role. */
  children: PropTypes.node,
};
