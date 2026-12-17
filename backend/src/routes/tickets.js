const express = require('express');
const router = express.Router();
const pool = require('../db');

// create ticket + history entry
router.post('/tickets', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// get all tickets from specific client
router.get('/tickets/client/:clientID', async (req, res) => {
    try {
        const response = await pool.query(
            `SELECT * FROM ticket t WHERE t.client_id = $1;`,
            [req.params.clientID]
        );
        res.status(200).json(response.rows);
    } catch (err) {
        return res.status(500).json({error: "Database query failed: " + err.message})
    }
});

// get all tickets from a specific service owner
router.get('/tickets/owner/:ownerID', async (req, res) => {
    try {
        const response = await pool.query(
            `SELECT t.* FROM ticket t
            JOIN service s ON t.service_id = s.id
            JOIN users u ON s.owner_id = u.id
            WHERE u.id = $1;
            `,
            [req.params.ownerID]
        );
        res.status(200).json(response.rows);
    } catch (err) {
        return res.status(500).json({error: "Database query failed: " + err.message})
    }
});

// update ticket state
router.patch('/tickets/:id/:state', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// get ticket history
router.get('/tickets/history/:id', async (req, res) => {
    try {
        const response = await pool.query(
            `SELECT * FROM ticket_state_change tsc
            WHERE tsc.ticket_id = $1
            ORDER BY tsc.updated_at ASC;
            `,
            [req.params.id]
        );
        return res.status(200).json(response.rows);
    } catch (err) {
        return res.status(500).json({error: "Database query failed: " + err.message})
    }
});

module.exports = router;