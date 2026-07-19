// IMPORTS
const axios = require('axios');
const cheerio = require('cheerio');

// SETUP
const SEARCH_QUERIES = [
  'software developer',
  'software engineer',
  'frontend developer',
  'backend developer',
  'fullstack developer',
  'devops engineer',
  'web developer',
];

// DEFINE DELAY
const QUERY_DELAY_MS = 1000;

// DEFINE HEADERS
const REQUEST_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  Connection: 'keep-alive',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
};

// FUNCTION: DELAY
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// FUNCTION: FETCH PAGE
async function fetchPage(query, start = 0) {

  // DEFINE URL
  const url = `https://ch.indeed.com/jobs?q=${encodeURIComponent(query)}&l=Switzerland&sort=date&start=${start}`;

  // FETCH CONTENT
  const response = await axios.get(url, {
    headers: REQUEST_HEADERS,
    timeout: 15000,
    maxRedirects: 5,
  });

  // RETURN DATA
  return response.data;
}

// FUNCTION: PARSE LISTINGS
function parseListings(html) {

  // SETUP JOBS
  const jobs = [];

  // DEFINE MATCH
  const mosaicMatch = html.match(
    /window\.mosaic\.providerData\["mosaic-provider-jobcards"\]\s*=\s*({.*?});\s*$/m,
  );

  // IF MATCH
  if (mosaicMatch) {

    // TRY-CATCH BLOCK
    try {

      // PARSE DATA
      const data = JSON.parse(mosaicMatch[1]);
      const results = data?.metaData?.mosaicProviderJobCardsModel?.results || [];

      // LOOP OVER RESULTS
      for (const item of results) {

        // ADD JOB
        jobs.push({
          id: `indeed-${item.jobkey || item.jk}`,
          title: item.title || item.displayTitle || 'Unknown',
          company: item.company || 'Unknown',
          location: item.formattedLocation || item.jobLocationCity || 'Switzerland',
          tags: [],
          url: `https://ch.indeed.com/viewjob?jk=${item.jobkey || item.jk}`,
          postedAt: item.pubDate
            ? new Date(item.pubDate).toISOString()
            : parseRelativeDate(item.formattedRelativeTime || ''),
          source: 'indeed',
          description: (item.snippet || item.jobSnippet?.text || '')
            .replace(/<[^>]*>/g, '')
            .slice(0, 200),
        });
      }

      // RETURN JOBS
      return jobs;

    // HANDLE ERRORS
    } catch (e) {

      // PRINT ERROR
      console.error('[Indeed] Failed to parse mosaic data:', e.message);
    }
  }

  // FALLBACK: PARSE HTML WITH CHEERIO WHEN THE JSON PAYLOAD IS NOT AVAILABLE
  const $ = cheerio.load(html);

  // LOOP OVER JOB ELEMENTS
  $('[data-jk]').each((i, el) => {

    // GET JOB KEY
    const $el = $(el);
    const jk = $el.attr('data-jk');

    // SKIP ELEMENTS WITHOUT KEY
    if (!jk) {
      return;
    }

    // GET TITLE
    const titleElement = $el.find('h2.jobTitle span[title], h2.jobTitle a').first();
    const title = titleElement.attr('title') || titleElement.text().trim();

    // GET COMPANY
    const company = $el
      .find('[data-testid="company-name"], .companyName')
      .first()
      .text()
      .trim();

    // GET LOCATION
    const location = $el
      .find('[data-testid="text-location"], .companyLocation')
      .first()
      .text()
      .trim();

    // GET SNIPPET AND DATE
    const snippet = $el.find('.job-snippet, [class*="snippet"]').first().text().trim();
    const dateText = $el.find('.date, [class*="date"]').first().text().trim();

    // SKIP ELEMENTS WITHOUT TITLE
    if (!title) {
      return;
    }

    // ADD JOB
    jobs.push({
      id: `indeed-${jk}`,
      title,
      company: company || 'Unknown',
      location: location || 'Switzerland',
      tags: [],
      url: `https://ch.indeed.com/viewjob?jk=${jk}`,
      postedAt: parseRelativeDate(dateText),
      source: 'indeed',
      description: (snippet || '').slice(0, 200),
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
  const match = text.match(/(\d+)\s*(day|hour|minute|week|month)/i);

  // IF MATCH
  if (match) {

    // GET NUMBER AND UNIT
    const num = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();

    // SUBTRACT MATCHED DURATION
    if (unit.startsWith('hour')) {
      now.setHours(now.getHours() - num);
    } else if (unit.startsWith('minute')) {
      now.setMinutes(now.getMinutes() - num);
    } else if (unit.startsWith('day')) {
      now.setDate(now.getDate() - num);
    } else if (unit.startsWith('week')) {
      now.setDate(now.getDate() - num * 7);
    } else if (unit.startsWith('month')) {
      now.setMonth(now.getMonth() - num);
    }

    // RETURN DATE
    return now.toISOString();
  }

  // RETURN CURRENT DATE FOR FRESH POSTINGS
  if (
    text.toLowerCase().includes('just posted') ||
    text.toLowerCase().includes('today')
  ) {
    return now.toISOString();
  }

  // RETURN CURRENT DATE AS FALLBACK
  return now.toISOString();
}

// FUNCTION: SCRAPE
async function scrape() {

  // PRINT INFO
  console.log('[Indeed.ch] Fetching developer jobs...');
  console.log(
    '[Indeed.ch] Note: Indeed uses Cloudflare protection - results may be limited',
  );

  // SETUP STATE
  const seenIds = new Set();
  const jobs = [];

  // LOOP OVER QUERIES
  for (const query of SEARCH_QUERIES) {

    // TRY-CATCH BLOCK
    try {

      // FETCH PAGE
      const html = await fetchPage(query);

      // SKIP QUERY WHEN BLOCKED BY CLOUDFLARE
      if (
        html.includes('Just a moment') ||
        html.includes('challenge-platform') ||
        html.length < 10000
      ) {
        console.log(`[Indeed.ch] "${query}": blocked by Cloudflare`);
        continue;
      }

      // GET LISTINGS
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
      console.log(`[Indeed.ch] "${query}": ${listings.length} results, ${added} new`);

    // HANDLE ERRORS
    } catch (e) {

      // PRINT ERROR
      console.error(`[Indeed.ch] Error for "${query}": ${e.message}`);
    }

    // WAIT BEFORE NEXT QUERY
    await delay(QUERY_DELAY_MS);
  }

  // PRINT TOTAL
  if (jobs.length === 0) {
    console.log(
      '[Indeed.ch] No jobs retrieved (Cloudflare blocking). This is expected for server-side scraping.',
    );
  } else {
    console.log(`[Indeed.ch] Total unique jobs: ${jobs.length}`);
  }

  // RETURN JOBS
  return jobs;
}

// EXPORTS
module.exports = { scrape };
