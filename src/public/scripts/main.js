// IMPORTS
import { loadJobs, loadStatus, triggerScrape } from './api.js';
import { elements, getSourceButtons } from './dom.js';
import { applyFilters, clearTagFilter, setSourceFilter, setTagFilter, syncFilterControls } from './filters.js';

// FUNCTION: HANDLE TABLE INTERACTION
const handleTableInteraction = (event) => {

  // HANDLE TAG BUTTON CLICK
  const tagButton = event.target.closest('[data-tag]');
  if (tagButton) {
    setTagFilter(tagButton.dataset.tag);
    return;
  }

  // IGNORE DIRECT LINK CLICKS
  if (event.target.closest('a')) {
    return;
  }

  // OPEN JOB ON ROW CLICK
  const row = event.target.closest('[data-job-url]');
  if (row) {
    window.open(row.dataset.jobUrl, '_blank', 'noopener,noreferrer');
  }
};

// FUNCTION: BIND EVENTS
const bindEvents = () => {

  // BIND STATIC EVENTS
  elements.refreshButton.addEventListener('click', triggerScrape);
  elements.searchInput.addEventListener('input', applyFilters);
  elements.clearTagButton.addEventListener('click', clearTagFilter);
  elements.tableWrap.addEventListener('click', handleTableInteraction);

  // BIND SOURCE FILTER BUTTONS
  getSourceButtons().forEach((button) => {
    button.addEventListener('click', () => setSourceFilter(button.dataset.source));
  });
};

// FUNCTION: INIT
const init = async () => {

  // BIND UI EVENTS
  bindEvents();

  // SYNC DEFAULT FILTER STATE
  syncFilterControls();

  // LOAD INITIAL DATA
  await loadStatus();
  await loadJobs();
};

// START APP
init();
