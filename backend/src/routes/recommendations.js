const express = require("express");
const router = express.Router();
const pool = require("../db");
const authenticateToken = require("../middlewares/auth");

async function rankServices(clientID) {
    // fallback rating of "3" if no ratings are found
    const result = await pool.query(
        `SELECT s.*, (
            COUNT (DISTINCT t.id) *
            (COALESCE(AVG(r.rating), 3) / 5.0) + 1
        ) AS SCORE
        FROM service s
        LEFT JOIN ticket t
            ON t.service_id = s.id
            AND t.client_id = $1
        LEFT JOIN rating r
            ON r.service_id = s.id
        GROUP BY s.id
        ORDER BY score DESC
        LIMIT 5`,
        [clientID]
    );

    // {score, ...service}
    // ...service is all attributes that weren't already "extracted"
    return result.rows.map(
        ({score, ...service}) => service
    );
}

/*
Get top five recommended services for a client. Each Service gets assigned a "score", which is
[the number of times the client has used this service] * [average rating / 5] +1
*/
router.get("/services/recommended/:clientID", authenticateToken, async (req, res) => {
    // input validation
    const clientID = Number(req.params.clientID);
    if (!Number.isInteger(clientID) || clientID < 0) {
        return res.status(400).json({error: "Client ID must be a non-negative integer!"});
    }

    if (req.user.role !== "CLIENT") {
        return res.status(403).json({error: "Access denied!"});
    }

    try {
        const ranked = await rankServices(clientID);
        res.status(200).json(ranked);
    } catch (err) {
        console.log({ error: "Database query failed: " + err.message })
        return res.status(500).json({ error: "Internal Server error" });
    }
});

module.exports = router;
