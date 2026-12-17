const express = require('express');
const router = express.Router();
const pool = require('../db');

// create service
router.post('/services', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// get all services
router.get('/services', async (req, res) => {
    try {
        const response = await pool.query(
            `SELECT * FROM service s`
        );
        res.status(200).json(response.rows);
    } catch (err) {
        return res.status(500).json({error: "Database query failed: " + err.message});
    }
});

// update service
router.put('/services/:id', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// delete service, set refs to null
router.delete('/services/:id', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// get all categories
router.get('/services/categories', async (req, res) => {
    try {
        const response = await pool.query(
            `SELECT * FROM service_category sc`
        );
        res.status(200).json(response.rows);
    } catch (err) {
        return res.status(500).json({error: "Database query failed: " + err.message});
    }
});

module.exports = router;
