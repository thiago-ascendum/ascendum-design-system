import PropTypes from 'prop-types';
import { Button } from './Button.jsx';
import './NavigationBar.css';

const LogoMark = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="12" fill="currentColor" />
    <path d="M7 15.5c0-3 2.2-5 5-5 2.6 0 4.5 1.8 4.5 4.2M12 6.5v7M9.5 9l2.5-2.5L14.5 9" fill="none" stroke="var(--ctx-logo-glyph)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * The top bar of a page: logo, a few links and one call to action. Use it once per page, at the top.
 * Compact is for narrow screens: the logo mark and one Menu button. The menu it opens is not part of this component.
 * For a dark bar, set data-context="inverted" on the bar or its section, as Figma sets the Context mode: the bar, the logo and the button follow.
 * Children replace the links; with none it draws the Figma example. Props mirror the Figma component: Variant.
 */
export function NavigationBar({ variant = 'default', children, onClick, ariaExpanded, ariaControls, ...rest }) {
  const compact = variant === 'compact';
  return (
    <header className={`ds-navigation-bar ds-navigation-bar--${variant}`} {...rest}>
      <a className="ds-navigation-bar__logo" href="#" aria-label="Ascendum home">{compact ? <LogoMark /> : 'ascendum'}</a>
      <nav className="ds-navigation-bar__nav" aria-label="Main">
        {compact ? <Button style="outline" label="Menu" onClick={onClick} aria-expanded={ariaExpanded} aria-controls={ariaControls} /> : (
          <>
            {children !== undefined ? children : (
              ['Work', 'Services', 'About', 'Insights'].map((l) => <a className="ds-navigation-bar__link" href="#" key={l}>{l}</a>)
            )}
            <Button style="outline" label="Get in touch" />
          </>
        )}
      </nav>
    </header>
  );
}

NavigationBar.propTypes = {
  /** Figma: Variant. Default shows the links and the call to action; Compact, for narrow screens, shows the logo mark and a Menu button. */
  variant: PropTypes.oneOf(['default', 'compact']),
  /** Link elements (use class ds-navigation-bar__link). Leave out for the Figma example. Compact does not show them. */
  children: PropTypes.node,
  /** Called by the Menu button in Compact. */
  onClick: PropTypes.func,
  /** Compact: whether the menu the button opens is showing. Goes to aria-expanded on the Menu button. */
  ariaExpanded: PropTypes.bool,
  /** Compact: id of the menu the button opens. Goes to aria-controls on the Menu button. */
  ariaControls: PropTypes.string,
};
