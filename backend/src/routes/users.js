const express = require('express');
const router = express.Router();
const pool = require('../db');

// user login
router.post('/users/login', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// create user
router.post('/users', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// get user info
router.get('/users/:id', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, email, role, created_at, firstname, lastname, address_id
            FROM users u WHERE u.id = $1`,
            [req.params.id]
        );
        return res.status(200).json(result.rows[0]);
    } catch (err) {
        return res.status(500).json({error: "Database query failed: " + err.message})
    }
});

// update user info
router.put('/users/:id', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// reset password
router.patch('/users/:id', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

module.exports = router;