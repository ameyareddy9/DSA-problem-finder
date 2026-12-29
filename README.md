# DSA Problem Finder

A coding problem tracker and search tool designed as a lightweight, faster (with enhanced searching) alternative to NeetCode 250.

**Live Demo:** [https://dsa-problem-finder.onrender.com/](https://dsa-problem-finder.onrender.com/)  
*(Hosted on Render's free tier — initial load may take 30–60 seconds to wake from inactivity.)*

## Features
- **Fuzzy Search:** Instant problem lookup powered by PostgreSQL's `pg_trgm` extension.
- **Tag & Difficulty Filtering:** Combine topic tags and difficulty levels to narrow down problems.
- **Random Unsolved Picker:** Jump straight into a random problem you haven't solved yet.
- **User Authentication & Progress Tracking:** Sign up, log in, and persist your solved status across sessions.
- **Fixed Navigation & Clean UI:** Built with vanilla HTML, CSS, and JavaScript for minimal overhead.

## Tech Stack
- **Frontend:** HTML, CSS, Vanilla JavaScript
- **Backend:** Node.js, Express
- **Database:** PostgreSQL (hosted on Neon) with `pg_trgm`
- **Deployment:** Render (Web Service)

## Local Setup

1. Clone the repository:
   ```bash
   git clone [https://github.com/ameyareddy9/DSA-problem-finder.git](https://github.com/ameyareddy9/DSA-problem-finder.git)
   cd DSA-problem-finder
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory:
   ```env
   DATABASE_URL=your_postgresql_connection_string
   SESSION_SECRET=your_random_secret_string
   NODE_ENV=development
   ```

4. Seed the database (250 problems):
   ```bash
   node populatedb.js
   ```

5. Start the server:
   ```bash
   npm start
   ```

## Planned Improvements
- Replace in-memory session storage with a persistent PostgreSQL session store (`connect-pg-simple`).

## Acknowledgements
- Problem references, titles, tags, and external links are sourced from [LeetCode](https://leetcode.com/). All rights to the original problems belong to LeetCode.
- Problem list structure inspired by [NeetCode 250](https://neetcode.io/).
