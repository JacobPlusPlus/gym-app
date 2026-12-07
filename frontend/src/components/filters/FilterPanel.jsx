import './FilterPanel.css';

const FilterPanel = ({
  ariaLabel = 'Filters',
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  searchAriaLabel = 'Search',
  selectValue,
  onSelectChange,
  selectOptions = [],
  selectAriaLabel = 'Filter option',
  onReset,
  hasActiveFilters = false,
  chips = [],
  chipsAriaLabel = 'Filter categories',
  resultsCount,
  totalCount,
}) => {
  return (
    <section className="filter-panel card" aria-label={ariaLabel}>
      <div className="filter-top">
        <div className="filter-search-wrap">
          <input
            className="input"
            type="text"
            aria-label={searchAriaLabel}
            placeholder={searchPlaceholder}
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          {search && (
            <button
              type="button"
              className="filter-clear-btn"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
            >
              ×
            </button>
          )}
        </div>

        {selectOptions.length > 0 && (
          <select
            className="input filter-select"
            aria-label={selectAriaLabel}
            value={selectValue}
            onChange={(event) => onSelectChange(event.target.value)}
          >
            {selectOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        )}

        <button type="button" className="filter-reset-btn" onClick={onReset} disabled={!hasActiveFilters}>
          Reset
        </button>
      </div>

      <div className="filter-bottom">
        <div className="filter-chips" role="group" aria-label={chipsAriaLabel}>
          {chips.map((chip) => (
            <button
              key={chip.value}
              type="button"
              className={`filter-chip ${chip.active ? 'is-active' : ''}`}
              aria-pressed={chip.active}
              onClick={chip.onClick}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {typeof resultsCount === 'number' && typeof totalCount === 'number' && (
          <div className="filter-meta">
            <span className="muted" aria-live="polite">
              Showing <strong>{resultsCount}</strong> of {totalCount}
            </span>
          </div>
        )}
      </div>
    </section>
  );
};

export default FilterPanel;
