const express = require("express");
const router = express.Router();
const pool = require("../db");
const authenticateToken = require("../middlewares/auth");

// create ticket + history entry
router.post("/tickets", async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// get all tickets from specific client
router.get("/tickets/client/:clientID", authenticateToken, async (req, res) => {

    // input validation
    const clientID = Number(req.params.clientID);
    if (!Number.isInteger(clientID) || clientID < 0) {
        return res.status(400).json({error: "Client ID must be a non-negative integer!"});
    }
    if (req.user.id !== Number(req.params.clientID)) {
        return res.status(403).json({error: "Access denied!"});
    }

    try {
        const response = await pool.query(
            `SELECT t.*, s.name FROM ticket t LEFT JOIN service s on t.service_id = s.id
             WHERE t.client_id = $1;`,
            [req.params.clientID]
        );
        res.status(200).json(response.rows);
    } catch (err) {
        return res.status(500).json({error: "Database query failed: " + err.message})
    }
});

// get all tickets from a specific service owner
router.get("/tickets/owner/:ownerID", authenticateToken, async (req, res) => {
    
    // input validation
    const ownerID = Number(req.params.ownerID);
    if (!Number.isInteger(ownerID) || ownerID < 0) {
        return res.status(400).json({error: "Owner ID must be a non-negative integer!"});
    }

    if (!(req.user.role === "SERVICE_OWNER" || req.user.role === "MANAGER")) {
        return res.status(403).json({error: "Access denied!"});
    }

    try {
        const response = await pool.query(
            `SELECT t.*, s.name FROM ticket t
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
router.patch("/tickets/:id/:state", async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// update ticket assignee or unassigns
router.patch("/tickets/assigning/:id/", async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// get ticket history
router.get("/tickets/history/:id", authenticateToken, async (req, res) => {

    // input validation
    const ticketID = Number(req.params.id);
    if (!Number.isInteger(ticketID) || ticketID < 0) {
        return res.status(400).json({error: "Ticket ID must be a non-negative integer!"});
    }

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