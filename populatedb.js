require('dotenv').config();
const pool = require('./db');

const seedProblems = [
  {
    title: 'Two Sum',
    url: 'https://leetcode.com/problems/two-sum/',
    platform: 'LeetCode',
    difficulty: 'Easy',
    rating: null,
    tags: ['Array', 'Hash Table'],
  },
  {
    title: 'Longest Increasing Subsequence',
    url: 'https://leetcode.com/problems/longest-increasing-subsequence/',
    platform: 'LeetCode',
    difficulty: 'Medium',
    rating: null,
    tags: ['DP', 'Binary Search'],
  },
  {
    title: 'Coin Change',
    url: 'https://leetcode.com/problems/coin-change/',
    platform: 'LeetCode',
    difficulty: 'Medium',
    rating: null,
    tags: ['DP', 'BFS'],
  },
  {
    title: 'Course Schedule',
    url: 'https://leetcode.com/problems/course-schedule/',
    platform: 'LeetCode',
    difficulty: 'Medium',
    rating: null,
    tags: ['Graphs', 'Topological Sort'],
  },
  {
    title: 'Trapping Rain Water',
    url: 'https://leetcode.com/problems/trapping-rain-water/',
    platform: 'LeetCode',
    difficulty: 'Hard',
    rating: null,
    tags: ['Array', 'Two Pointers'],
  },
];

async function main() {
  console.log('Seeding database...');
  try {
    for (const p of seedProblems) {
      // 1. Insert the problem (ignore if URL already exists)
      const problemRes = await pool.query(
        `INSERT INTO problems (title, url, platform, difficulty, rating)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (url) DO NOTHING
         RETURNING id`,
        [p.title, p.url, p.platform, p.difficulty, p.rating]
      );

      // If it was already in the DB, fetch its existing id
      let problemId;
      if (problemRes.rows.length > 0) {
        problemId = problemRes.rows[0].id;
      } else {
        const existing = await pool.query(
          'SELECT id FROM problems WHERE url = $1',
          [p.url]
        );
        problemId = existing.rows[0].id;
      }

      // 2. Insert each tag and link it in problem_tags
      for (const tagName of p.tags) {
        const tagRes = await pool.query(
          `INSERT INTO tags (name)
           VALUES ($1)
           ON CONFLICT (name) DO NOTHING
           RETURNING id`,
          [tagName]
        );

        let tagId;
        if (tagRes.rows.length > 0) {
          tagId = tagRes.rows[0].id;
        } else {
          const existingTag = await pool.query(
            'SELECT id FROM tags WHERE name = $1',
            [tagName]
          );
          tagId = existingTag.rows[0].id;
        }

        await pool.query(
          `INSERT INTO problem_tags (problem_id, tag_id)
           VALUES ($1, $2)
           ON CONFLICT DO NOTHING`,
          [problemId, tagId]
        );
      }
    }
    console.log('Done seeding!');
  } catch (err) {
    console.error('Error seeding database:', err);
  } finally {
    await pool.end();
  }
}

main();
