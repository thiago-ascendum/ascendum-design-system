import PropTypes from 'prop-types';
import './SectionFullWidth.css';

/**
 * Full-bleed section with four layouts: Text Left, Text Right, Text Only and Media Only.
 * Use it for the main moments of a page, alternating Default and Inverted (data-context="inverted" on a parent).
 * The media slot is a dashed placeholder, filled on the instance. Children replace the heading and body.
 * Props mirror the Figma component: Layout and Media size.
 */
export function SectionFullWidth({ layout = 'text-left', mediaSize = 'standard', children }) {
  const large = mediaSize === 'large' && layout !== 'text-only';
  const hasText = layout !== 'media-only';
  const hasMedia = layout !== 'text-only';
  // The order follows the Figma layers, so Text Right keeps the media first when the columns stack.
  const media = hasMedia ? <div className="ds-section-full-width__media" role="img" aria-label="Media placeholder" /> : null;
  return (
    <section data-media-size={hasMedia ? mediaSize : undefined} className={`ds-section-full-width ds-section-full-width--${layout}`}>
      <div className="ds-section-full-width__row">
        {layout === 'text-right' ? media : null}
        {hasText ? (
          <div className="ds-section-full-width__text">
            {children || (
              <>
                <h2 className="ds-section-full-width__heading">{large ? 'One idea, shown next to the thing itself' : 'A main moment of the page'}</h2>
                <p className="ds-section-full-width__body">{large ? 'Pair one message with one image, so the visual does the explaining and the words stay short.' : 'Pick the layout by content: text, media or both, and alternate light and dark down the page.'}</p>
              </>
            )}
          </div>
        ) : null}
        {layout === 'text-right' ? null : media}
      </div>
    </section>
  );
}

SectionFullWidth.propTypes = {
  /** Figma: Layout. Text Left and Text Right put text beside media; Text Only and Media Only use one. */
  layout: PropTypes.oneOf(['text-left', 'text-right', 'text-only', 'media-only']),
  /** Figma: Media size. Standard is 320px and Large is 360px. Ignored for Text Only. */
  mediaSize: PropTypes.oneOf(['standard', 'large']),
  /** Heading and body, replacing the sample text. */
  children: PropTypes.node,
};
