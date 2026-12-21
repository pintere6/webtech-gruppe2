const express = require("express");
const router = express.Router();
const pool = require("../db");

// create work log
router.post("/worklogs",  async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// create rating
router.post("/ratings/:service/:clientID", async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// update work log
router.put("/worklogs/:id", async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// get all ratings for a service
router.get("/ratings/:service", async (req, res) => {

    // input validation
    const serviceID = Number(req.params.service);
    if (!Number.isInteger(serviceID) || serviceID < 0) {
        return res.status(400).json({error: "Service ID must be a non-negative integer!"});
    }

    try {
        const response = await pool.query(
            `SELECT * FROM rating r
            WHERE r.service_id = $1
            ORDER BY r.created_at ASC`,
            [req.params.service]
        );
        res.status(200).json(response.rows);
    } catch (err) {
        return res.status(500).json({error: "Database query failed: " + err.message})
    }
})

module.exports = router;