import { useId } from 'react';
import PropTypes from 'prop-types';
import './LocationCard.css';

const CITY = 'Cincinnati, USA';
const ADDRESS = '10290 Alliance Road\nCincinnati, OH 45242';
const PHONE = '+1 513 792 5100';

/**
 * One office: city, address and phone. Use it on the contact page. Not for people (use Person Card).
 * Props mirror the Figma component: City, Address, Phone.
 */
export function LocationCard({ city = CITY, address = ADDRESS, phone = PHONE }) {
  const id = useId();
  return (
    <article className="ds-location-card" aria-labelledby={id}>
      <h3 className="ds-location-card__city" id={id}>{city}</h3>
      <address className="ds-location-card__address">{address}</address>
      {phone && <p className="ds-location-card__phone">{phone}</p>}
    </article>
  );
}

LocationCard.propTypes = {
  /** Figma: City. City and country. */
  city: PropTypes.string,
  /** Figma: Address. A new line in the text is a new line on the card. */
  address: PropTypes.string,
  /** Figma: Phone. In international format. */
  phone: PropTypes.string,
};
