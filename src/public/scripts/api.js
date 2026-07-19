// IMPORTS
import { SOURCE_LABELS } from './config.js';
import { elements } from './dom.js';
import { applyFilters } from './filters.js';
import { state } from './state.js';
import { setRefreshButtonLoading, showToast, updateStatusDisplay } from './ui.js';

// FUNCTION: FETCH JSON
const fetchJson = async (url, options) => {

  // SEND REQUEST
  const response = await fetch(url, options);

  // THROW ERROR, IF REQUEST FAILED
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  // RETURN JSON RESPONSE
  return response.json();
};

// FUNCTION: LOAD STATUS
const loadStatus = async () => {
  try {

    // GET STATUS DATA
    const data = await fetchJson('/api/status');

    // UPDATE STATUS UI
    updateStatusDisplay(data);

  } catch (error) {

    // LOG STATUS ERRORS
    console.error('Failed to load status', error);
  }
};

// FUNCTION: LOAD JOBS
const loadJobs = async () => {
  try {

    // GET JOB DATA
    state.allJobs = await fetchJson('/api/jobs');

    // UPDATE JOB COUNT
    elements.totalCount.textContent = state.allJobs.length;

    // APPLY ACTIVE FILTERS
    applyFilters();

  } catch (error) {

    // SHOW LOAD ERROR
    showToast('Failed to load jobs', 'error');
  }
};

// FUNCTION: TRIGGER SCRAPE
const triggerScrape = async () => {

  // STOP, IF SCRAPE IS ALREADY RUNNING
  if (state.isScraping) {
    return;
  }

  // MARK SCRAPE AS ACTIVE
  state.isScraping = true;

  // SHOW LOADING STATE
  setRefreshButtonLoading(true);

  try {

    // START SCRAPE
    const data = await fetchJson('/api/scrape', { method: 'POST' });

    // HANDLE SUCCESSFUL SCRAPE
    if (data.success) {

      // CREATE SOURCE SUMMARY
      const sourceSummary = Object.entries(data.sources)
        .filter(([, value]) => value > 0)
        .map(([key, value]) => `${SOURCE_LABELS[key] || key}: ${value}`)
        .join(', ');

      // SHOW SUCCESS MESSAGE
      showToast(
        `✓ ${data.totalJobs} jobs (${data.newJobs} new) — ${sourceSummary}`,
        'success',
      );

      // REFRESH STATUS AND JOBS
      await loadStatus();
      await loadJobs();
      return;
    }

    // SHOW GENERIC ERROR MESSAGE
    showToast('Scrape completed with errors', 'error');

  } catch (error) {

    // SHOW SCRAPE ERROR
    showToast(`Scrape failed: ${error.message}`, 'error');

  } finally {

    // RESET SCRAPE STATE
    state.isScraping = false;

    // RESTORE BUTTON STATE
    setRefreshButtonLoading(false);
  }
};

// EXPORTS
export {
  loadStatus,
  loadJobs,
  triggerScrape,
};
