require('dotenv').config();
const express = require('express');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use(express.static('public'));

app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: 'ok', dbTime: result.rows[0].now });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database connection failed' });
  }
});

app.get('/api/problems', async (req, res) => {
  try {
    const { search, difficulty, platform, tag } = req.query;
    const conditions = [];
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`p.title ILIKE $${values.length}`);
    }

    if (difficulty) {
      values.push(difficulty);
      conditions.push(`p.difficulty = $${values.length}`);
    }

    if (platform) {
      values.push(platform);
      conditions.push(`p.platform = $${values.length}`);
    }

    if (tag) {
      values.push(tag);
      conditions.push(`EXISTS (
        SELECT 1
        FROM problem_tags pt2
        JOIN tags t2 ON pt2.tag_id = t2.id
        WHERE pt2.problem_id = p.id AND t2.name ILIKE $${values.length}
      )`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT
        p.id,
        p.title,
        p.url,
        p.platform,
        p.difficulty,
        p.rating,
        COALESCE(ARRAY_AGG(t.name) FILTER (WHERE t.name IS NOT NULL), '{}') AS tags
      FROM problems p
      LEFT JOIN problem_tags pt ON p.id = pt.problem_id
      LEFT JOIN tags t ON pt.tag_id = t.id
      ${whereClause}
      GROUP BY p.id
      ORDER BY p.id
    `;

    const result = await pool.query(query, values);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch problems' });
  }
});

app.get('/api/tags', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name FROM tags ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch tags' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
