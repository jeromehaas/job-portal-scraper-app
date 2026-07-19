// IMPORTS
import { elements, getSourceButtons } from './dom.js';
import { renderJobsTable } from './render.js';
import { state } from './state.js';
import { setTagFilterVisibility, updateFilterSummary } from './ui.js';

// FUNCTION: SYNC SOURCE BUTTONS
const syncSourceButtons = () => {

  // TOGGLE ACTIVE BUTTON STATE
  getSourceButtons().forEach((button) => {
    button.classList.toggle(
      'filters-bar__button--active',
      button.dataset.source === state.activeSource,
    );
  });
};

// FUNCTION: SYNC FILTER CONTROLS
const syncFilterControls = () => {

  // SYNC ACTIVE SOURCE BUTTON
  syncSourceButtons();

  // SYNC TAG FILTER BUTTON
  setTagFilterVisibility(Boolean(state.activeTag));
};

// FUNCTION: SET SOURCE FILTER
const setSourceFilter = (source) => {

  // STORE ACTIVE SOURCE
  state.activeSource = source;

  // SYNC SOURCE BUTTONS
  syncSourceButtons();

  // APPLY FILTERS
  applyFilters();
};

// FUNCTION: SET TAG FILTER
const setTagFilter = (tag) => {

  // STORE ACTIVE TAG
  state.activeTag = tag;

  // SHOW CLEAR BUTTON
  setTagFilterVisibility(true);

  // APPLY FILTERS
  applyFilters();
};

// FUNCTION: CLEAR TAG FILTER
const clearTagFilter = () => {

  // RESET ACTIVE TAG
  state.activeTag = null;

  // HIDE CLEAR BUTTON
  setTagFilterVisibility(false);

  // APPLY FILTERS
  applyFilters();
};

// FUNCTION: APPLY FILTERS
const applyFilters = () => {

  // GET SEARCH QUERY
  const query = elements.searchInput.value.toLowerCase().trim();
  let filteredJobs = state.allJobs;

  // FILTER BY SOURCE
  if (state.activeSource !== 'all') {
    filteredJobs = filteredJobs.filter((job) => job.source === state.activeSource);
  }

  // FILTER BY TAG
  if (state.activeTag) {
    filteredJobs = filteredJobs.filter((job) => {
      return (
        (job.tags || []).some(
          (tag) => tag.toLowerCase() === state.activeTag.toLowerCase(),
        ) ||
        (job.title || '').toLowerCase().includes(state.activeTag.toLowerCase())
      );
    });
  }

  // FILTER BY SEARCH QUERY
  if (query) {
    filteredJobs = filteredJobs.filter((job) => {

      // CREATE SEARCH TEXT
      const haystack = [
        job.title,
        job.company,
        job.location,
        job.description,
        ...(job.tags || []),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }

  // UPDATE SUMMARY
  updateFilterSummary(
    filteredJobs.length,
    state.allJobs.length,
    Boolean(query || state.activeSource !== 'all' || state.activeTag),
  );

  // RENDER FILTERED JOBS
  renderJobsTable(filteredJobs);
};

// EXPORTS
export {
  syncFilterControls,
  setSourceFilter,
  setTagFilter,
  clearTagFilter,
  applyFilters,
};
