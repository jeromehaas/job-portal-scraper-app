// IMPORTS
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const swissdevjobs = require('./scrapers/swissdevjobs');
const jobsch = require('./scrapers/jobsch');
const jobscout24 = require('./scrapers/jobscout24');
const indeed = require('./scrapers/indeed');

// SETUP
const app = express();
const PORT = Number(process.env.PORT) || 3000;

// DEFINE PATHS
const DATA_FILE = path.join(__dirname, 'data', 'jobs.json');
const STATUS_FILE = path.join(__dirname, 'data', 'status.json');

// DEFINE EMPTY STATUS
const EMPTY_STATUS = {
  lastScrapeAt: null,
  jobCount: 0,
  sources: {},
};

// DEFINE SCRAPERS
const SCRAPERS = {
  swissdevjobs,
  jobsch,
  jobscout24,
  indeed,
};

// APPLY MIDDLEWARE
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// FUNCTION: READ JSON FILE
function readJsonFile(filePath, fallbackValue) {
  
  // TRY-CATCH BLOCK
  try {
    
    // IF FILE DOES NOT EXIST
    if (!fs.existsSync(filePath)) {
      
      // RETURN FALLBACK
      return fallbackValue;
    }

    // RETURN FILE
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
  // HANDLE ERRORS
  } catch (error) {
    
    // PRINT ERROR
    console.error(`Error reading ${path.basename(filePath)}:`, error.message);
    
    // RETURN FALLBACK
    return fallbackValue;
  }
}

// FUNCTION: WRITE JSON FILE
function writeJsonFile(filePath, value) {
  
  // CREATE DIR
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  
  // WRITE FILE
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2));
}

// FUNCTION: READ JOBS
function readJobs() {
  
  // RETURN FILE
  return readJsonFile(DATA_FILE, []);
}

// FUNCTION: WRITE JOBS
function writeJobs(jobs) {
  
  // WRITE FILE
  writeJsonFile(DATA_FILE, jobs);
}

// FUNCTION: READ STATUS
function readStatus() {
  
  // RETURN FILE
  return readJsonFile(STATUS_FILE, EMPTY_STATUS);
}

// FUNCTION: WRITE STATUS
function writeStatus(status) {
  
  // WRITE FILE
  writeJsonFile(STATUS_FILE, status);
}

// FUNCTION: SORT JOBS BY POSTED AT
function sortJobsByPostedAt(jobs) {
  
  // RETURN JOBS
  return jobs.sort((left, right) => {
    return new Date(right.postedAt) - new Date(left.postedAt);
  });
}

// FUNCTION: DEDUPLICATE JOBS
function deduplicateJobs(existingJobs, freshJobs) {
  
  // SETUP MAP
  const jobsByUrl = new Map();

  // FILL MAP
  for (const job of existingJobs) {
    jobsByUrl.set(job.url, job);
  }

  // SETUP COUNTER
  let added = 0;
  
  // LOOP OVER JOBS
  for (const job of freshJobs) {
    
    // COUNT UP COUNTER
    if (!jobsByUrl.has(job.url)) {
      added += 1;
    }

    // ADD JOB
    jobsByUrl.set(job.url, job);
  }

  // RETURN JOBS
  return {
    jobs: Array.from(jobsByUrl.values()),
    added,
  };
}

// FUNCTION: RUN SCRAPER
async function runScraper(name, scraper, freshJobs, results, errors) {
  
  // TRY-CATCH BLOCK
  try {
    
    // GET ALL JOBS
    const jobs = await scraper.scrape();
    
    // GET JOBS AND JOBS LENGTH
    results[name] = jobs.length;
    freshJobs.push(...jobs);
    
  // HANDLE ERRORS
  } catch (error) {
    
    // ADD ERRORS
    errors[name] = error.message;
    
    // PRINT ERROR
    console.error(`[${name}] ✗ ${error.message}`);
  }
}

// ROUTES
app.get('/api/status', (req, res) => {
  
  // GET STATUS AND JOBS
  const status = readStatus();
  const jobs = readJobs();

  // SEND RESPONSE
  res.json({
    lastScrapeAt: status.lastScrapeAt,
    jobCount: jobs.length,
    sources: status.sources || {},
  });
});

// ROUTE: GET JOBS
app.get('/api/jobs', (req, res) => {
  
  // GET ALL JOBS
  const jobs = sortJobsByPostedAt(readJobs());
  
  // SEND RESPONSE
  res.json(jobs);
});

// ROUTE: SCRAPE JOBS
app.post('/api/scrape', async (req, res) => {

  // SETUP STATE
  const results = {
    swissdevjobs: 0,
    jobsch: 0,
    jobscout24: 0,
    indeed: 0,
  };
  
  // SETUP ERRORS
  const errors = {};
  
  // SETUP FRESH JOBS
  const freshJobs = [];

  // CONTAINER PROMISES
  await Promise.all(
    
    // RUN SCRAPER FOR ALL SITES
    Object.entries(SCRAPERS).map(([name, scraper]) => {
      return runScraper(name, scraper, freshJobs, results, errors);
    }),
  );

  // GET EXISTING JOBS
  const existingJobs = readJobs();
  
  // GET DEDUPLICATED JOBS
  const { jobs: mergedJobs, added } = deduplicateJobs(existingJobs, freshJobs);

  // SORT AND WRITE JOBS
  sortJobsByPostedAt(mergedJobs);
  writeJobs(mergedJobs);

  // WRITE STATUS
  writeStatus({
    lastScrapeAt: new Date().toISOString(),
    jobCount: mergedJobs.length,
    sources: results,
  });

  // SEND RESPONSE
  res.json({
    success: true,
    totalJobs: mergedJobs.length,
    newJobs: added,
    sources: results,
    errors: Object.keys(errors).length > 0 ? errors : undefined,
  });
});

// ROUTE: SEND UI
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// START SERVER
app.listen(PORT, () => {
  console.log(`App is up and running on port ${PORT}!`);
});
