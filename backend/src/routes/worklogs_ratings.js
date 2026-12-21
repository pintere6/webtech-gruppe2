const express = require("express");
const router = express.Router();
const pool = require("../db");

function validateWorklogBody(body) {
    const { ticketID, timeSpent, material } = body;
    let errors = [];

    if (!Number.isInteger(Number(ticketID)) || ticketID < 0) errors.push("ticketID must be a non-negative integer");
    if (!isNaN(Number(timeSpent)) || timeSpent < 0) errors.push("timeSpent must be a non-negative number");
    if (typeof material !== "string") errors.push("material must be a string");
    if (typeof material === "string" && material.trim() === "") errors.push("material must be a non-empty string");

    return errors;
}

// create work log
router.post("/worklogs", authenticateToken, async (req, res) => {
    if (req.user.role !== "SERVICE_OWNER") {
        return res.status(403).json({error: "Access denied!"});
    }

    const errors = validateWorklogBody(req.body);
    if (errors.length > 0) {
        return res.status(400).json({error: errors});
    }

    const { ticketID, timeSpent, material } = body;

    try {
        const existingCheck = await pool.query(
            `SELECT 1 FROM work_log WHERE ticket_id = $1`,
            [ticketID]
        );
        if (existingCheck.rowCount > 0) {
            return res.status(409).json({error: "Ticket already has a work log. Please edit it instead."});
        }

        const logID = await pool.query(
            `INSERT INTO work_log (ticket_id, time_spent, material)
            VALUES ($1, $2, $3)
            RETURNING id;`, 
            [ticketID, timeSpent, material]
        );

        res.status(201).json({logID: logID.rows[0].id});

    } catch (error) {
        return res.status(500).json({error: "Internal server error"});
    }

});

// create rating
router.post("/ratings/:service/:clientID", async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// update work log
router.put("/worklogs", authenticateToken, async (req, res) => {
    if (req.user.role !== "SERVICE_OWNER") {
        return res.status(403).json({error: "Access denied!"});
    }

    const errors = validateWorklogBody(req.body);
    if (errors.length > 0) {
        return res.status(400).json({error: errors});
    }

    const { ticketID, timeSpent, material } = body;

    try {

        const existingCheck = await pool.query(
            `SELECT 1 FROM work_log WHERE ticket_id = $1`,
            [ticketID]
        );
        if (existingCheck.rowCount === 0) {
            return res.status(409).json({error: "Ticket does not have a work log. Please create one instead."});
        }

        const id = await pool.query(
            `UPDATE work_log
            SET time_spent = $1, material = $2
            WHERE ticket_id = $3
            RETURNING id`,
            [timeSpent, material, ticketID]
        );

        return res.status(201).json({logID: id.rows[0].id});

    } catch (error) {
        return res.status(500).json({error: "Internal server error"});
    }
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