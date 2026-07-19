// IMPORTS
const axios = require('axios');

// SETUP
const SEARCH_QUERIES = [
  'software developer',
  'software engineer',
  'frontend developer',
  'backend developer',
  'fullstack developer',
  'devops engineer',
  'web developer',
  'mobile developer',
  'data engineer',
  'cloud engineer',
  'platform engineer',
];

// DEFINE PAGINATION
const ROWS_PER_PAGE = 20;
const MAX_PAGES = 5;

// DEFINE DELAY
const QUERY_DELAY_MS = 300;

// DEFINE HEADERS
const REQUEST_HEADERS = {
  'User-Agent': 'job-portal-scraper-app/1.0 (personal job search tool)',
  Accept: 'application/json',
};

// FUNCTION: DELAY
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// FUNCTION: FETCH QUERY
async function fetchQuery(query) {

  // SETUP STATE
  const allDocs = [];
  let page = 1;

  // LOOP OVER PAGES
  while (page <= MAX_PAGES) {

    // DEFINE URL
    const start = (page - 1) * ROWS_PER_PAGE;
    const url = `https://www.jobs.ch/api/v1/public/search?query=${encodeURIComponent(query)}&rows=${ROWS_PER_PAGE}&start=${start}`;

    // FETCH CONTENT
    const response = await axios.get(url, {
      headers: REQUEST_HEADERS,
      timeout: 15000,
    });

    // ADD DOCS
    const docs = response.data?.documents || [];
    allDocs.push(...docs);

    // STOP AFTER LAST PAGE
    const totalHits = response.data?.total_hits || 0;
    if (start + docs.length >= totalHits || docs.length === 0) {

      // EXIT LOOP
      break;
    }

    // COUNT UP PAGE
    page += 1;
  }

  // RETURN DOCS
  return allDocs;
}

// FUNCTION: PARSE DOC
function parseDoc(doc) {

  // SETUP STATE
  const links = doc._links || {};
  const enLink = links.detail_en?.href || '';
  const tags = [];

  // GET GRADE TAGS (JOBS.CH EXPOSES WORKLOAD RANGES AS TAG METADATA)
  const gradeTags =
    doc.tags?.filter((tag) => tag.type === 'employment_grade') || [];

  // LOOP OVER GRADE TAGS
  for (const gradeTag of gradeTags) {

    // ADD WORKLOAD RANGE
    if (gradeTag.value_min && gradeTag.value_max) {
      tags.push(`${gradeTag.value_min}-${gradeTag.value_max}%`);
    }
  }

  // RETURN JOB
  return {
    id: `jobsch-${doc.job_id}`,
    title: doc.title || 'Unknown',
    company: doc.company_name || 'Unknown',
    location: doc.place || 'Switzerland',
    tags,
    url: enLink || `https://www.jobs.ch/en/vacancies/detail/${doc.job_id}/`,
    postedAt: doc.publication_date || doc.initial_publication_date || new Date().toISOString(),
    source: 'jobsch',
    description: (doc.preview || '').replace(/<[^>]*>/g, '').slice(0, 200),
  };
}

// FUNCTION: SCRAPE
async function scrape() {

  // PRINT INFO
  console.log('[Jobs.ch] Fetching developer jobs...');

  // SETUP STATE
  const seenIds = new Set();
  const jobs = [];

  // LOOP OVER QUERIES
  for (const query of SEARCH_QUERIES) {

    // TRY-CATCH BLOCK
    try {

      // GET DOCS
      const docs = await fetchQuery(query);

      // SETUP COUNTER
      let added = 0;

      // LOOP OVER DOCS
      for (const doc of docs) {

        // SKIP DUPLICATES
        if (!doc.job_id || seenIds.has(doc.job_id)) continue;

        // ADD JOB
        seenIds.add(doc.job_id);
        jobs.push(parseDoc(doc));

        // COUNT UP COUNTER
        added++;
      }

      // PRINT RESULT
      console.log(`[Jobs.ch] "${query}": ${docs.length} results, ${added} new`);

    // HANDLE ERRORS
    } catch (e) {

      // PRINT ERROR
      console.error(`[Jobs.ch] Error for "${query}": ${e.message}`);
    }

    // WAIT BEFORE NEXT QUERY
    await delay(QUERY_DELAY_MS);
  }

  // PRINT TOTAL
  console.log(`[Jobs.ch] Total unique jobs: ${jobs.length}`);

  // RETURN JOBS
  return jobs;
}

// EXPORTS
module.exports = { scrape };
