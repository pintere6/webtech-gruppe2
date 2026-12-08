const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const cfg = require('./config.json')

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool(cfg.database);

app.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: 'ok', dbTime: result.rows[0].now });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get('/users', async (req, res) => {
  try {
    const result = await pool.query('Select * from users;');
    res.json({ status: 'ok', users: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.listen(3000, () => {
  console.log('Server läuft auf http://localhost:3000');
});