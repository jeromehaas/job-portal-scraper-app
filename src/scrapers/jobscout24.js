// IMPORTS
const axios = require('axios');
const cheerio = require('cheerio');

// SETUP
const SEARCH_QUERIES = [
  'software+developer',
  'software+engineer',
  'frontend+developer',
  'backend+developer',
  'fullstack+developer',
  'devops+engineer',
  'web+developer',
  'cloud+engineer',
  'data+engineer',
];

// DEFINE DELAY
const QUERY_DELAY_MS = 500;

// DEFINE HEADERS
const REQUEST_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml',
  'Accept-Language': 'en-US,en;q=0.9',
};

// FUNCTION: DELAY
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// FUNCTION: FETCH PAGE
async function fetchPage(query, page = 1) {

  // DEFINE URL
  const url =
    page > 1
      ? `https://www.jobscout24.ch/en/jobs/${query}/in-switzerland/?page=${page}`
      : `https://www.jobscout24.ch/en/jobs/${query}/in-switzerland/`;

  // FETCH CONTENT
  const response = await axios.get(url, {
    headers: REQUEST_HEADERS,
    timeout: 15000,
  });

  // RETURN DATA
  return response.data;
}

// FUNCTION: PARSE LISTINGS
function parseListings(html) {

  // SETUP STATE
  const $ = cheerio.load(html);
  const jobs = [];

  // GET JOB ELEMENTS
  const jobElements = $('[data-job-id]');

  // LOOP OVER JOB ELEMENTS
  jobElements.each((i, el) => {

    // GET JOB ID
    const $el = $(el);
    const jobId = $el.attr('data-job-id');

    // SKIP ELEMENTS WITHOUT ID
    if (!jobId) {
      return;
    }

    // GET TITLE AND DETAIL LINK
    const titleEl = $el.find('[class*="title"] a, a[class*="title"]').first();
    const title = titleEl.text().trim();
    const detailHref =
      titleEl.attr('href') ||
      $el.find('a[href^="/en/job/"]').first().attr('href') ||
      '';

    // GET COMPANY, LOCATION AND DATE
    const spans = $el.find('.job-attributes span');
    const company = spans.eq(0).text().trim();
    const location = spans.eq(1).text().trim();
    const dateText = $el.find('.job-date').text().trim();

    // SETUP TAGS
    const tags = [];

    // COLLECT TAGS
    $el.find('.job-tags .tag').each((_, tagEl) => {
      const tag = $(tagEl).text().trim().toLowerCase();
      if (tag) {
        tags.push(tag);
      }
    });

    // GET DESCRIPTION
    const desc = $el.find('.job-description').text().trim();

    // SKIP ELEMENTS WITHOUT TITLE
    if (!title) {
      return;
    }

    // BUILD URL AND DATE
    const url = detailHref.startsWith('http')
      ? detailHref
      : `https://www.jobscout24.ch${detailHref}`;
    const postedAt = parseRelativeDate(dateText);

    // ADD JOB
    jobs.push({
      id: `jobscout24-${jobId}`,
      title,
      company: company || 'Unknown',
      location: location || 'Switzerland',
      tags: tags.slice(0, 8),
      url,
      postedAt,
      source: 'jobscout24',
      description: (desc || '').slice(0, 200),
    });
  });

  // RETURN JOBS
  return jobs;
}

// FUNCTION: PARSE RELATIVE DATE
function parseRelativeDate(text) {

  // RETURN CURRENT DATE ON EMPTY TEXT
  if (!text) {
    return new Date().toISOString();
  }

  // MATCH NUMBER AND UNIT
  const now = new Date();
  const match = text.match(/(\d+)\s*(d|w|m|h|min)/i);

  // IF MATCH
  if (match) {

    // GET NUMBER AND UNIT
    const num = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();

    // SUBTRACT MATCHED DURATION
    if (unit === 'h' || unit === 'min') {
      now.setHours(now.getHours() - (unit === 'h' ? num : 0));
      now.setMinutes(now.getMinutes() - (unit === 'min' ? num : 0));
    } else if (unit === 'd') {
      now.setDate(now.getDate() - num);
    } else if (unit === 'w') {
      now.setDate(now.getDate() - num * 7);
    } else if (unit === 'm') {
      now.setMonth(now.getMonth() - num);
    }

    // RETURN DATE
    return now.toISOString();
  }

  // RETURN CURRENT DATE AS FALLBACK
  return now.toISOString();
}

// FUNCTION: SCRAPE
async function scrape() {

  // PRINT INFO
  console.log('[JobScout24] Fetching developer jobs...');

  // SETUP STATE
  const seenIds = new Set();
  const jobs = [];

  // LOOP OVER QUERIES
  for (const query of SEARCH_QUERIES) {

    // TRY-CATCH BLOCK
    try {

      // GET LISTINGS
      const html = await fetchPage(query);
      const listings = parseListings(html);

      // SETUP COUNTER
      let added = 0;

      // LOOP OVER LISTINGS
      for (const job of listings) {

        // SKIP DUPLICATES
        if (seenIds.has(job.id)) continue;

        // ADD JOB
        seenIds.add(job.id);
        jobs.push(job);

        // COUNT UP COUNTER
        added++;
      }

      // PRINT RESULT
      console.log(
        `[JobScout24] "${query.replace(/\+/g, ' ')}": ${listings.length} results, ${added} new`,
      );

    // HANDLE ERRORS
    } catch (e) {

      // PRINT ERROR
      console.error(`[JobScout24] Error for "${query}": ${e.message}`);
    }

    // WAIT BEFORE NEXT QUERY
    await delay(QUERY_DELAY_MS);
  }

  // PRINT TOTAL
  console.log(`[JobScout24] Total unique jobs: ${jobs.length}`);

  // RETURN JOBS
  return jobs;
}

// EXPORTS
module.exports = { scrape };
