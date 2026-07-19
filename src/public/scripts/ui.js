// IMPORTS
import { elements } from './dom.js';
import { relativeTime } from './utils.js';

// FUNCTION: UPDATE STATUS DISPLAY
const updateStatusDisplay = (data) => {

  // SHOW LAST SCRAPE TIME, IF AVAILABLE
  if (data.lastScrapeAt) {
    elements.lastScraped.textContent = `Last scraped ${relativeTime(data.lastScrapeAt)}`;
  } else {
    elements.lastScraped.textContent = 'Never scraped - click Refresh Jobs to start';
  }

  // COUNT ACTIVE SOURCES
  const activeSources = Object.entries(data.sources || {}).filter(
    ([, value]) => value > 0,
  ).length;

  // UPDATE ACTIVE SOURCE COUNT
  elements.sourcesCount.textContent = activeSources || '-';
};

// FUNCTION: SET REFRESH BUTTON LOADING
const setRefreshButtonLoading = (isLoading) => {

  // TOGGLE BUTTON STATE
  elements.refreshButton.disabled = isLoading;

  // TOGGLE BUTTON ICON
  elements.refreshIcon.innerHTML = isLoading
    ? '<span class="button__spinner"></span>'
    : '🔄';

  // TOGGLE BUTTON LABEL
  elements.refreshLabel.textContent = isLoading ? 'Scraping...' : 'Refresh Jobs';
};

// FUNCTION: SET TAG FILTER VISIBILITY
const setTagFilterVisibility = (isVisible) => {

  // TOGGLE CLEAR BUTTON
  elements.clearTagButton.hidden = !isVisible;
};

// FUNCTION: UPDATE FILTER SUMMARY
const updateFilterSummary = (filteredCount, totalCount, hasFilters) => {

  // UPDATE FILTERED JOB COUNT
  elements.filteredCount.textContent = filteredCount;

  // UPDATE RESULT SUMMARY
  elements.resultInfo.textContent = hasFilters
    ? `Showing ${filteredCount} of ${totalCount} jobs`
    : '';
};

// FUNCTION: SHOW TOAST
const showToast = (message, type = '') => {

  // SETUP CLASS NAMES
  const classNames = ['toast'];

  // ADD TOAST TYPE, IF AVAILABLE
  if (type) {
    classNames.push(`toast--${type}`);
  }

  // SHOW TOAST
  classNames.push('toast--visible');

  // UPDATE TOAST CONTENT
  elements.toast.textContent = message;
  elements.toast.className = classNames.join(' ');

  // CLEAR EXISTING TIMER
  clearTimeout(elements.toast._timer);

  // HIDE TOAST AFTER DELAY
  elements.toast._timer = setTimeout(() => {
    elements.toast.classList.remove('toast--visible');
  }, 5000);
};

// EXPORTS
export {
  updateStatusDisplay,
  setRefreshButtonLoading,
  setTagFilterVisibility,
  updateFilterSummary,
  showToast,
};
