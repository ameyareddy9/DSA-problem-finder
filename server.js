require('dotenv').config();
const express = require('express');
const pool = require('./db');

const bcrypt = require('bcryptjs');
const session = require('express-session');


const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use(express.static('public'));

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    },
  })
);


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

    let solvedSelect = 'FALSE AS solved';
    let progressJoin = '';
    let orderBy = 'ORDER BY p.id';

    if (req.session.userId) {
      values.push(req.session.userId);
      progressJoin = `LEFT JOIN user_progress up ON up.problem_id = p.id AND up.user_id = $${values.length}`;
      solvedSelect = 'BOOL_OR(up.user_id IS NOT NULL) AS solved';
    }

    if (search) {
      values.push(search.trim());
      const sIdx = values.length;
      values.push(`%${search.trim()}%`);
      const likeIdx = values.length;

      conditions.push(`(
        p.title ILIKE $${likeIdx}
        OR similarity(p.title, $${sIdx}) > 0.2
        OR EXISTS (
          SELECT 1
          FROM problem_tags pt_s
          JOIN tags t_s ON pt_s.tag_id = t_s.id
          WHERE pt_s.problem_id = p.id
            AND (t_s.name ILIKE $${likeIdx} OR similarity(t_s.name, $${sIdx}) > 0.3)
        )
      )`);

      orderBy = `ORDER BY similarity(p.title, $${sIdx}) DESC, p.id`;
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
        ${solvedSelect},
        COALESCE(ARRAY_AGG(t.name) FILTER (WHERE t.name IS NOT NULL), '{}') AS tags
      FROM problems p
      LEFT JOIN problem_tags pt ON p.id = pt.problem_id
      LEFT JOIN tags t ON pt.tag_id = t.id
      ${progressJoin}
      ${whereClause}
      GROUP BY p.id
      ${orderBy}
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

app.get('/api/me', (req, res) => {
  if (!req.session.userId) {
    return res.json({ user: null });
  }
  res.json({
    user: { id: req.session.userId, username: req.session.username },
  });
});

app.post('/api/signup', async (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    const password = req.body.password || '';

    if (!username || password.length < 4) {
      return res
        .status(400)
        .json({ error: 'Username is required and password must be at least 4 characters.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (username, password_hash)
       VALUES ($1, $2)
       RETURNING id, username`,
      [username, passwordHash]
    );

    const user = result.rows[0];
    req.session.userId = user.id;
    req.session.username = user.username;
    res.status(201).json({ user });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Username already taken.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const username = (req.body.username || '').trim();
    const password = req.body.password || '';

    const result = await pool.query(
      'SELECT id, username, password_hash FROM users WHERE username = $1',
      [username]
    );

    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    req.session.userId = user.id;
    req.session.username = user.username;
    res.json({ user: { id: user.id, username: user.username } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed.' });
    }
    res.clearCookie('connect.sid');
    res.json({ ok: true });
  });
});

app.post('/api/problems/:id/toggle', async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Please log in to track progress.' });
  }

  const problemId = Number(req.params.id);
  const userId = req.session.userId;

  if (!Number.isInteger(problemId)) {
    return res.status(400).json({ error: 'Invalid problem id.' });
  }

  try {
    const deleted = await pool.query(
      'DELETE FROM user_progress WHERE user_id = $1 AND problem_id = $2 RETURNING problem_id',
      [userId, problemId]
    );

    if (deleted.rowCount > 0) {
      return res.json({ solved: false });
    }

    await pool.query(
      'INSERT INTO user_progress (user_id, problem_id) VALUES ($1, $2)',
      [userId, problemId]
    );
    res.json({ solved: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update progress.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
