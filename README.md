# Job Portal Scraper App

![Node.js](https://img.shields.io/badge/Node.js-18%2B-green)
![Express](https://img.shields.io/badge/Express-4.x-black)
![Cheerio](https://img.shields.io/badge/Cheerio-Scraping-orange)

Job Portal Scraper App is a small Node.js application for tracking developer jobs in Switzerland. It exposes a simple Express API, stores scraped results locally in JSON files, and ships with a lightweight browser UI for searching and filtering listings from multiple Swiss job boards.

## Requirements
- Node.js
- Internet access to the supported job boards

## Installation
Install dependencies:

```bash
npm install
```

## Environment variables
Create a `.env` file in the project root if you want to override the default port:

```env
PORT=3000
```

## Run the application
In the root of the application, run this command:

```bash
npm run dev
```

For a regular start command:

```bash
npm start
```

## Application data
Scraped data is stored locally in these files:

- `src/data/jobs.json`
- `src/data/status.json`

## Project structure
- `src/server.js`
- `src/scrapers/`
- `src/public/`
- `src/data/`

## API routes
- `GET /api/status`
- `GET /api/jobs`
- `POST /api/scrape`

## Supported sources
- SwissDevJobs
- Jobs.ch
- JobScout24
- Indeed.ch
