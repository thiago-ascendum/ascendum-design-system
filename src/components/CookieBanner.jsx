import { useId } from 'react';
import PropTypes from 'prop-types';
import { Button } from './Button.jsx';
import './CookieBanner.css';

const TITLE = 'Cookies on this site';
const TEXT = 'We use essential cookies to run the site and, with your consent, analytics cookies to improve it.';

/**
 * Consent for cookies, on the inverted surface. It does not block the page. Reject all and Accept all carry the same
 * weight on purpose. Where it sits on the page is decided by the layout around it, not by the component.
 * onClick is called by the three buttons: event.currentTarget.value is "settings", "reject" or "accept".
 * Props mirror the Figma component: Title, Text.
 */
export function CookieBanner({ title = TITLE, text = TEXT, onClick }) {
  const id = useId();
  return (
    <section className="ds-cookie-banner" data-context="inverted" aria-labelledby={id}>
      <h2 className="ds-cookie-banner__title" id={id}>{title}</h2>
      <p className="ds-cookie-banner__text">{text}</p>
      <div className="ds-cookie-banner__actions">
        <Button label="Cookie settings" style="ghost" value="settings" onClick={onClick} />
        <Button label="Reject all" style="outline" value="reject" onClick={onClick} />
        <Button label="Accept all" style="outline" value="accept" onClick={onClick} />
      </div>
    </section>
  );
}

CookieBanner.propTypes = {
  /** Figma: Title. */
  title: PropTypes.string,
  /** Figma: Text. Up to two lines. */
  text: PropTypes.string,
  onClick: PropTypes.func,
};
