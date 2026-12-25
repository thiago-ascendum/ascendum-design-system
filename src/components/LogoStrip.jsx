import { Children, useId } from 'react';
import PropTypes from 'prop-types';
import './LogoStrip.css';

const TITLE = 'Proudly recognised';
const PLACEHOLDERS = 6;

/**
 * A row of client or award logos. Each slot holds one logo, in one colour. Keep four to eight.
 * It follows the Context mode: a parent with data-context="inverted" inverts it.
 * Each child is one logo (an img with alt text); without children the strip shows the six Figma placeholders.
 * Props mirror the Figma component: Title, Show title.
 */
export function LogoStrip({ title = TITLE, showTitle = true, children }) {
  const id = useId();
  const logos = Children.toArray(children);
  const empty = logos.length === 0;
  const slots = empty ? Array.from({ length: PLACEHOLDERS }, (_, i) => `Logo ${i + 1}`) : logos;
  return (
    <section className="ds-logo-strip" {...(showTitle ? { 'aria-labelledby': id } : { 'aria-label': title })}>
      {showTitle ? <h2 className="ds-logo-strip__title" id={id}>{title}</h2> : null}
      <ul className="ds-logo-strip__logos">
        {slots.map((logo, i) => (
          <li className={`ds-logo-strip__slot${empty ? ' ds-logo-strip__slot--empty' : ''}`} key={logo.key ?? i}>{logo}</li>
        ))}
      </ul>
    </section>
  );
}

LogoStrip.propTypes = {
  /** Figma: Title. It still names the section for screen readers when the title is hidden. */
  title: PropTypes.string,
  /** Figma: Show title. */
  showTitle: PropTypes.bool,
  /** The logos, one element each: an img whose alt is the name of the client or award. */
  children: PropTypes.node,
};
