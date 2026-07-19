// IMPORTS
const axios = require('axios');

// SETUP
const API_URL = 'https://swissdevjobs.ch/api/jobsLight';

// DEFINE HEADERS
const REQUEST_HEADERS = {
  'User-Agent': 'job-portal-scraper-app/1.0 (personal job search tool)',
  Accept: 'application/json',
};

// FUNCTION: BUILD SALARY
function buildSalary(item) {

  // SETUP SALARY PARTS
  const salaryParts = [];

  // ADD LOWER BOUND
  if (item.annualSalaryFrom) {
    salaryParts.push(`CHF ${item.annualSalaryFrom.toLocaleString()}`);
  }

  // ADD UPPER BOUND
  if (item.annualSalaryTo && item.annualSalaryTo !== item.annualSalaryFrom) {
    salaryParts.push(`CHF ${item.annualSalaryTo.toLocaleString()}`);
  }

  // RETURN RANGE
  if (salaryParts.length === 2) {
    return `${salaryParts[0]} - ${salaryParts[1]}`;
  }

  // RETURN SINGLE VALUE
  return salaryParts[0] || '';
}

// FUNCTION: BUILD LOCATION
function buildLocation(item) {

  // GET WORKPLACE
  const workplace =
    item.workplace === 'remote' ? 'Remote' : item.workplace === 'hybrid' ? 'Hybrid' : '';

  // RETURN LOCATION
  return [item.actualCity, workplace].filter(Boolean).join(', ') || 'Switzerland';
}

// FUNCTION: BUILD DESCRIPTION
function buildDescription(item, salary) {

  // RETURN DESCRIPTION
  return [
    item.expLevel ? `${item.expLevel} · ` : '',
    item.jobType || '',
    item.techCategory ? ` · ${item.techCategory}` : '',
    salary ? ` · ${salary}/yr` : '',
  ].join('').slice(0, 200);
}

// FUNCTION: SCRAPE
async function scrape() {

  // PRINT INFO
  console.log('[SwissDevJobs] Fetching jobs...');

  // FETCH CONTENT
  const response = await axios.get(API_URL, {
    headers: REQUEST_HEADERS,
    timeout: 20000,
  });

  // GET LISTINGS
  const listings = Array.isArray(response.data) ? response.data : [];

  // PRINT RESULT
  console.log(`[SwissDevJobs] Got ${listings.length} total listings`);

  // SETUP JOBS
  const jobs = [];

  // LOOP OVER LISTINGS
  for (const item of listings) {

    // SKIP INVALID AND PAUSED LISTINGS
    if (!item || !item.name || item.isPaused) {
      continue;
    }

    // GET TAGS AND SALARY
    const technologies = Array.isArray(item.technologies) ? item.technologies.map((technology) => technology.toLowerCase()) : [];
    const filterTags = Array.isArray(item.filterTags) ? item.filterTags.map((tag) => tag.toLowerCase()) : [];
    const salary = buildSalary(item);

    // ADD JOB
    jobs.push({
      id: `swissdevjobs-${item._id}`,
      title: item.name,
      company: item.company || 'Unknown',
      location: buildLocation(item),
      tags: [...new Set([...technologies, ...filterTags])].slice(0, 10),
      url: `https://swissdevjobs.ch/jobs/${item.jobUrl}`,
      postedAt: item.activeFrom || new Date().toISOString(),
      source: 'swissdevjobs',
      description: buildDescription(item, salary),
      salary,
    });
  }

  // PRINT TOTAL
  console.log(`[SwissDevJobs] Processed ${jobs.length} jobs`);

  // RETURN JOBS
  return jobs;
}

// EXPORTS
module.exports = { scrape };
