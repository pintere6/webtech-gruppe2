const express = require("express");
const router = express.Router();
const pool = require("../db");
const authenticateToken = require("../middlewares/auth");
function validateRatingBody(body, serviceID = 0) {
  const { rating, message } = body;
  let errors = [];

  if (rating === undefined) errors.push("Missing rating");
  if (message === undefined) errors.push("Missing message");
  if (serviceID === undefined) errors.push("Missing serviceID");

  if (!Number.isInteger(Number(rating)) || rating > 5 || rating < 1)
    errors.push("Rating must be an integer 1-5");
  if (typeof message !== "string") errors.push("Message must be a string");
  if (!Number.isInteger(Number(serviceID)) || serviceID < 0)
    errors.push("serviceID must be a non-negative integer");

  return errors;
}
function validateWorklogBody(body) {
  const { ticketID, timeSpent, material } = body;
  let errors = [];

  if (ticketID === undefined) errors.push("Missing ticketID");
  if (timeSpent === undefined) errors.push("Missing timeSpent");
  if (material === undefined) errors.push("Missing material");

  if (!Number.isInteger(Number(ticketID)) || ticketID < 0)
    errors.push("ticketID must be a non-negative integer");
  if (isNaN(Number(timeSpent)) || timeSpent < 0)
    errors.push("timeSpent must be a non-negative number");
  if (typeof material !== "string") errors.push("material must be a string");

  return errors;
}
// get rating
router.get("/ratings/service/:service", authenticateToken, async (req, res) => {
  if (req.user.role !== "CLIENT") {
    return res.status(403).json({ error: "Access denied!" });
  }
  try {
    const response = await pool.query(
      `SELECT * FROM rating WHERE service_id = $1 and client_id = $2 ORDER BY created_at DESC LIMIT 3`,
      [req.params.service, req.user.id],
    );

    if (response.rowCount == 0) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.status(200).json(response.rows);
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
});
router.get("/ratings/:ticketID", authenticateToken, async (req, res) => {
  if (req.user.role !== "CLIENT") {
    return res.status(403).json({ error: "Access denied!" });
  }
  try {
    const response = await pool.query(
      `SELECT * FROM rating WHERE ticket_id = $1 and client_id = $2`,
      [req.params.ticketID, req.user.id],
    );

    if (response.rowCount == 0) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.status(200).json(response.rows[0]);
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
});
// create rating
router.post("/ratings/:service", authenticateToken, async (req, res) => {
  if (req.user.role !== "CLIENT") {
    return res.status(403).json({ error: "Access denied!" });
  }

  const errors = validateRatingBody(req.body, req.params.service);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors });
  }

  const { rating, message, ticketID } = req.body;

  try {
    await pool.query(
      `INSERT INTO rating (ticket_id, service_id, client_id, rating, message)
            VALUES ($1, $2, $3, $4, $5);`,
      [ticketID, req.params.service, req.user.id, rating, message],
    );

    return res.status(201).json({ message: "success" });
  } catch (error) {
    if (error.code == 23505) {
      return res
        .status(409)
        .json({ error: "Rating already exists for this service and client." });
    }
    return res.status(500).json({ error: "Internal server error" });
  }
});
// create rating
router.put("/ratings/:ticketID", authenticateToken, async (req, res) => {
  if (req.user.role !== "CLIENT") {
    return res.status(403).json({ error: "Access denied!" });
  }

  const errors = validateRatingBody(req.body, req.user.id);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors });
  }

  const { rating, message } = req.body;

  try {
    await pool.query(
      `UPDATE rating SET rating =$2, message=$3 WHERE ticket_id=$1 ;`,
      [req.params.ticketID, rating, message],
    );

    return res.status(200).json({ message: "success" });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
});

// create work log
router.post("/worklogs", authenticateToken, async (req, res) => {
  if (req.user.role !== "SERVICE_OWNER") {
    return res.status(403).json({ error: "Access denied!" });
  }

  const errors = validateWorklogBody(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors });
  }

  const { ticketID, timeSpent, material } = req.body;

  try {
    const existingCheck = await pool.query(
      `SELECT 1 FROM work_log WHERE ticket_id = $1`,
      [ticketID],
    );
    if (existingCheck.rowCount > 0) {
      return res
        .status(409)
        .json({
          error: "Ticket already has a work log. Please edit it instead.",
        });
    }

    const logID = await pool.query(
      `INSERT INTO work_log (ticket_id, time_spent, material)
            VALUES ($1, $2, $3)
            RETURNING id;`,
      [ticketID, timeSpent, material],
    );

    res.status(201).json({ logID: logID.rows[0].id });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
});

// update work log
router.put("/worklogs", authenticateToken, async (req, res) => {
  if (req.user.role !== "SERVICE_OWNER") {
    return res.status(403).json({ error: "Access denied!" });
  }

  const errors = validateWorklogBody(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors });
  }

  const { ticketID, timeSpent, material } = req.body;

  try {
    const existingCheck = await pool.query(
      `SELECT 1 FROM work_log WHERE ticket_id = $1`,
      [ticketID],
    );
    if (existingCheck.rowCount === 0) {
      return res
        .status(404)
        .json({
          error: "Ticket does not have a work log. Please create one instead.",
        });
    }

    const id = await pool.query(
      `UPDATE work_log
            SET time_spent = $1, material = $2, updated_at = (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT
            WHERE ticket_id = $3
            RETURNING id`,
      [timeSpent, material, ticketID],
    );

    return res.status(201).json({ logID: id.rows[0].id });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
});

// get the log for a ticket
router.get("/worklogs/:ticketID", authenticateToken, async (req, res) => {
  const ticketID = Number(req.params.ticketID);
  if (!Number.isInteger(ticketID) || ticketID < 0) {
    return res
      .status(400)
      .json({ error: "Ticket ID must be a non-negative integer!" });
  }

  if (req.user.role !== "SERVICE_OWNER") {
    return res.status(403).json({ error: "Access denied!" });
  }

  try {
    const response = await pool.query(
      `SELECT *
            FROM work_log
            WHERE ticket_id = $1
            LIMIT 1;`,
      [ticketID],
    );
    if (response.rowCount < 1) {
      return res.status(404).json({ error: "log not found" });
    } else {
      return res.status(200).json(response.rows[0]);
    }
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// get all ratings for a service
router.get("/ratings/:service", async (req, res) => {
  // input validation
  const serviceID = Number(req.params.service);
  if (!Number.isInteger(serviceID) || serviceID < 0) {
    return res
      .status(400)
      .json({ error: "Service ID must be a non-negative integer!" });
  }

  try {
    const response = await pool.query(
      `SELECT * FROM rating r
            WHERE r.service_id = $1
            ORDER BY r.created_at ASC`,
      [req.params.service],
    );
    res.status(200).json(response.rows);
  } catch (err) {
    return res
      .status(500)
      .json({ error: "Database query failed: " + err.message });
  }
});

module.exports = router;
