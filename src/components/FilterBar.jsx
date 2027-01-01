import PropTypes from 'prop-types';
import { Badge } from './Badge.jsx';
import { Button } from './Button.jsx';
import { SearchBar } from './SearchBar.jsx';
import './FilterBar.css';

const COUNT = 'Showing 12 of 86 case studies';
const PLACEHOLDER = 'Search case studies';
const FILTERS = ['Healthcare', 'Finance'];

/**
 * Search, a filter button and the result count for a long list. Active filters show as badges with a way to clear them.
 * Place it right above the list it filters. The filter panel is not part of it (a Drawer can hold it).
 * onClick is called by both buttons: event.currentTarget.value is "filter" or "clear". onChange follows the search field.
 * Props mirror the Figma component: Count, Active filters.
 */
export function FilterBar({ count = COUNT, activeFilters = true, placeholder = PLACEHOLDER, name = 'search', onChange, onClick }) {
  const filters = Array.isArray(activeFilters) ? activeFilters : activeFilters ? FILTERS : [];
  return (
    <form className="ds-filter-bar" role="search" aria-label={placeholder} onSubmit={(event) => event.preventDefault()}>
      <div className="ds-filter-bar__controls">
        <div className="ds-filter-bar__search">
          <SearchBar placeholder={placeholder === PLACEHOLDER ? 'Search' : placeholder} aria-label={placeholder} name={name} onChange={onChange} />
        </div>
        <Button label="Filter" style="outline" value="filter" onClick={onClick} />
      </div>
      <div className="ds-filter-bar__result">
        <p className="ds-filter-bar__count" role="status">{count}</p>
        {filters.length ? (
          <>
            <ul className="ds-filter-bar__filters" aria-label="Active filters">
              {filters.map((label) => <li key={label}><Badge label={label} /></li>)}
            </ul>
            <Button label="Clear filters" style="ghost" value="clear" onClick={onClick} />
          </>
        ) : null}
      </div>
    </form>
  );
}

FilterBar.propTypes = {
  /** Figma: Count. How many results are showing, as a sentence. It is announced when it changes. */
  count: PropTypes.string,
  /** Figma: Active filters. true shows the filters of the Figma component; a list of words shows those; false hides them and Clear all. */
  activeFilters: PropTypes.oneOfType([PropTypes.bool, PropTypes.arrayOf(PropTypes.string)]),
  placeholder: PropTypes.string,
  name: PropTypes.string,
  onChange: PropTypes.func,
  onClick: PropTypes.func,
};
