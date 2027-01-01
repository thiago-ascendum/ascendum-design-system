import PropTypes from 'prop-types';
import { Button } from './Button.jsx';
import './SectionLetsConnect.css';

/**
 * Closing call to action. Use it once, as the last block of a page. Centred, with the gradient on the second line.
 * For a dark band, set data-context="inverted" on a parent: the section and its button follow.
 * Props mirror the Figma component: Variant.
 */
export function SectionLetsConnect({ variant = 'default' }) {
  return (
    <section className={`ds-section-lets-connect ds-section-lets-connect--${variant}`}>
      <h2 className="ds-section-lets-connect__title">
        <span className="ds-section-lets-connect__heading">Let&apos;s build something</span>
        <span className="ds-section-lets-connect__gradient">worth keeping.</span>
      </h2>
      <Button style="outline" label="Start a project" />
    </section>
  );
}

SectionLetsConnect.propTypes = {
  /** Figma: Variant. Only Default exists. */
  variant: PropTypes.oneOf(['default']),
};
