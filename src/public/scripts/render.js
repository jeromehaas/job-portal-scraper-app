// IMPORTS
import { SOURCE_LABELS, TAG_CLASS_MAP } from './config.js';
import { elements } from './dom.js';
import { state } from './state.js';
import { escapeHtml, relativeTime } from './utils.js';

// FUNCTION: GET TAG MODIFIER
const getTagModifier = (tag) => {

  // RETURN MAPPED MODIFIER
  return TAG_CLASS_MAP[tag.toLowerCase()] || 'default';
};

// FUNCTION: RENDER EMPTY STATE
const renderEmptyState = (hasJobs) => {

  // RENDER INITIAL EMPTY STATE
  if (!hasJobs) {
    return `
      <div class="empty-state">
        <div class="empty-state__icon">🇨🇭</div>
        <div class="empty-state__title">No jobs loaded yet</div>
        <div class="empty-state__subtitle">
          Hit <strong>Refresh Jobs</strong> to scrape developer positions from Swiss job boards.
        </div>
      </div>`;
  }

  // RENDER FILTER EMPTY STATE
  return `
    <div class="empty-state">
      <div class="empty-state__icon">😶‍🌫️</div>
      <div class="empty-state__title">No matches</div>
      <div class="empty-state__subtitle">Try adjusting your filters or search query.</div>
    </div>`;
};

// FUNCTION: RENDER TAGS
const renderTags = (tags) => {

  // RETURN TAG BUTTONS
  return (tags || [])
    .slice(0, 5)
    .map((tag) => {

      // GET TAG MODIFIER
      const modifier = getTagModifier(tag);

      // RETURN TAG BUTTON
      return `
        <button class="job-tags__tag job-tags__tag--${modifier}" type="button" data-tag="${escapeHtml(tag)}">
          ${escapeHtml(tag)}
        </button>`;
    }).join('');
};

// FUNCTION: RENDER ROW
const renderRow = (job, index) => {

  // SETUP SOURCE LABEL
  const sourceLabel = SOURCE_LABELS[job.source] || job.source;

  // SETUP SALARY CONTENT
  const salaryHtml = job.salary
    ? `<span class="jobs-table__salary">${escapeHtml(job.salary)}</span>`
    : '<span class="jobs-table__salary jobs-table__salary--empty">-</span>';

  // RETURN JOB ROW
  return `
    <tr class="jobs-table__row" data-job-url="${escapeHtml(job.url)}">
      <td class="jobs-table__cell jobs-table__cell--row-number">
        <span class="jobs-table__row-number">${index + 1}</span>
      </td>
      <td class="jobs-table__cell jobs-table__cell--title">
          <div class="jobs-table__title">
            <span class="jobs-table__title-text">${escapeHtml(job.title)}</span>
            ${job.description ? `<small class="jobs-table__description" title="${escapeHtml(job.description)}">${escapeHtml(job.description.slice(0, 90))}</small>` : ''}
          </div>
        </td>
        <td class="jobs-table__cell jobs-table__cell--company">
        <span class="jobs-table__company">${escapeHtml(job.company)}</span>
      </td>
      <td class="jobs-table__cell jobs-table__cell--location">
        <span class="jobs-table__location">📍 ${escapeHtml(job.location || 'Switzerland')}</span>
      </td>
      <td class="jobs-table__cell jobs-table__cell--tags">
        <div class="job-tags">${renderTags(job.tags)}</div>
      </td>
      <td class="jobs-table__cell jobs-table__cell--salary">${salaryHtml}</td>
      <td class="jobs-table__cell jobs-table__cell--source">
        <span class="source-badge source-badge--${job.source}">
          <span class="source-badge__dot"></span>
          ${sourceLabel}
        </span>
      </td>
      <td class="jobs-table__cell jobs-table__cell--time">
        <span class="jobs-table__time">${relativeTime(job.postedAt)}</span>
      </td>
      <td class="jobs-table__cell jobs-table__cell--link">
        <a class="jobs-table__link" href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer" title="Open job posting">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
            <polyline points="15 3 21 3 21 9"/>
            <line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
        </a>
      </td>
    </tr>`;
};

// FUNCTION: RENDER JOBS TABLE
const renderJobsTable = (jobs) => {

  // RENDER EMPTY STATE, IF NO JOBS ARE AVAILABLE
  if (jobs.length === 0) {
    elements.tableWrap.innerHTML = renderEmptyState(state.allJobs.length > 0);
    return;
  }

  // CREATE ROW MARKUP
  const rows = jobs.map(renderRow).join('');

  // RENDER TABLE
  elements.tableWrap.innerHTML = `
    <table class="jobs-table__table">
      <thead class="jobs-table__head">
        <tr class="jobs-table__head-row">
          <th class="jobs-table__header jobs-table__header--row-number">#</th>
          <th class="jobs-table__header jobs-table__header--title">Title</th>
          <th class="jobs-table__header jobs-table__header--company">Company</th>
          <th class="jobs-table__header jobs-table__header--location">Location</th>
          <th class="jobs-table__header jobs-table__header--tags">Tags</th>
          <th class="jobs-table__header jobs-table__header--salary">Salary</th>
          <th class="jobs-table__header jobs-table__header--source">Source</th>
          <th class="jobs-table__header jobs-table__header--time">Posted</th>
          <th class="jobs-table__header jobs-table__header--link">Link</th>
        </tr>
      </thead>
      <tbody class="jobs-table__body">${rows}</tbody>
    </table>`;
};

// EXPORTS
export {
  renderJobsTable,
};
