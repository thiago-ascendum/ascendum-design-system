import { useId } from 'react';
import PropTypes from 'prop-types';
import { Avatar } from './Avatar.jsx';
import './PersonCard.css';

const NAME = 'Amara Bello';
const ROLE = 'Design lead';
const BIO_TEXT = 'Amara leads design across our product work. She joined in 2019 from a product studio in Lagos.';
const LINK_LABEL = 'LinkedIn';

/**
 * One person: avatar, name, role, an optional short bio and a link to their profile. Use it for leadership and contacts.
 * Not for organisations (use Key Stakeholders Card).
 * Props mirror the Figma component: State, Name, Role, Bio text, Bio, Link label.
 */
export function PersonCard({ state = 'default', name = NAME, role = ROLE, bioText = BIO_TEXT, bio = true, linkLabel = LINK_LABEL, href, onClick }) {
  const nameId = useId();
  return (
    <article data-state={state} className="ds-person-card" aria-labelledby={nameId}>
      <span className="ds-person-card__avatar" aria-hidden="true">
        <Avatar name={name} size="large" />
      </span>
      <div className="ds-person-card__identity">
        <h3 className="ds-person-card__name" id={nameId}>{name}</h3>
        <p className="ds-person-card__role">{role}</p>
      </div>
      {bio ? <p className="ds-person-card__bio">{bioText}</p> : null}
      {href ? (
      <a className="ds-person-card__link" href={href} onClick={onClick} aria-describedby={nameId}>
        <span>{linkLabel}</span>
        <svg className="ds-person-card__arrow" viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true" focusable="false">
          <path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="2" />
        </svg>
      </a>
      ) : null}
    </article>
  );
}

PersonCard.propTypes = {
  /** Hover and keyboard focus are native link states. */
  state: PropTypes.oneOf(['default']),
  /** Figma: Name. Full name. The avatar takes its initials from it. */
  name: PropTypes.string,
  /** Figma: Role. */
  role: PropTypes.string,
  /** Figma: Bio text. Up to three lines. */
  bioText: PropTypes.string,
  /** Figma: Bio. Shows the bio text. */
  bio: PropTypes.bool,
  /** Figma: Link label. */
  linkLabel: PropTypes.string,
  href: PropTypes.string,
  onClick: PropTypes.func,
};
