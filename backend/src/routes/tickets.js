const express = require("express");
const router = express.Router();
const pool = require("../db");
const authenticateToken = require("../middlewares/auth");
const VALID_PRIORITYS = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const VALID_ROLES = ["CLIENT", "MANAGER", "SERVICE_OWNER"];
const VALID_STATES = [
  "NEW",
  "ASSIGNED",
  "IN_PROGRESS",
  "ON_HOLD",
  "RESOLVED",
  "CLOSED",
];

const ALLOWED_TRANSITIONS = {
  NEW: {
    ASSIGNED: ["MANAGER"],
    CLOSED: ["CLIENT", "MANAGER"],
  },
  ASSIGNED: {
    IN_PROGRESS: ["SERVICE_OWNER"],
    NEW: ["MANAGER"],
    ON_HOLD: ["SERVICE_OWNER"],
    ASSIGNED: ["MANAGER"],
    CLOSED: ["MANAGER"],
  },
  IN_PROGRESS: {
    RESOLVED: ["SERVICE_OWNER"],
    ON_HOLD: ["SERVICE_OWNER"],
    ASSIGNED: ["MANAGER"],
    NEW: ["SERVICE_OWNER"], // escalate/reject
    CLOSED: ["MANAGER"],
  },
  ON_HOLD: {
    IN_PROGRESS: ["SERVICE_OWNER"],
    CLOSED: ["MANAGER"],
  },
  RESOLVED: {
    IN_PROGRESS: ["SERVICE_OWNER", "CLIENT"],
    CLOSED: ["CLIENT", "MANAGER"],
  },
  CLOSED: {},
};

function validateNewTicketBody(body) {
  const { serviceID, clientID, title, desc, urgency } = body;
  let errors = [];

  if (!serviceID) errors.push("Missing serviceID");
  if (!clientID) errors.push("Missing clientID");
  if (!title) errors.push("Missing title");
  if (!desc) errors.push("Missing desc");

  if (!Number.isInteger(serviceID)) errors.push("serviceID must be a number");
  if (!Number.isInteger(clientID)) errors.push("clientID must be a number");
  if (typeof title !== "string") errors.push("title must be a string");
  if (typeof desc !== "string") errors.push("desc must be a string");
  if (!VALID_PRIORITYS.includes(urgency))
    errors.push(`invalid urgency: ${urgency}`);
  if (serviceID < 0) errors.push("serviceID must be a non-negative integer");
  if (clientID < 0) errors.push("clientID must be a non-negative integer");

  if (typeof title === "string" && title.trim() === "")
    errors.push("title must not be an empty string");
  if (typeof desc === "string" && desc.trim() === "")
    errors.push("descr must not be an empty string");

  if (!title || title.length > 200)
    errors.push("Title may only be up to 200 characters");

  return errors;
}

function validateTicketStateChangeBody(body, newStatus, ticketID, changedByID) {
  const { notes } = body;
  let errors = [];

  if (!ticketID) errors.push("Missing ticketID");
  if (!changedByID) errors.push("Missing changedByID");
  if (!newStatus) errors.push("Missing newStatus");
  if (!notes) errors.push("Missing notes");

  if (!Number.isInteger(ticketID)) errors.push("ticketID must be a number");
  if (!Number.isInteger(changedByID))
    errors.push("changedByID must be a number");
  if (typeof notes != "string") errors.push("notes must be a string");

  if (ticketID < 0) errors.push("ticketID must be non-negative");

  if (!VALID_STATES.includes(newStatus))
    errors.push(`invalid status: ${newStatus}`);

  return errors;
}

function validateStateChange(oldStatus, newStatus, role) {
  if (
    !VALID_STATES.includes(oldStatus) ||
    !VALID_STATES.includes(newStatus) ||
    !VALID_ROLES.includes(role)
  ) {
    return false;
  }
  const allowedRoles = ALLOWED_TRANSITIONS[oldStatus][newStatus] ?? [];
  return allowedRoles.includes(role);
}

function buildTicketFilters(client_id, query, baseConditions = []) {
  const conditions = [...baseConditions];
  const params = [];

  const addParam = (value) => {
    params.push(value);
    return `$${params.length}`;
  };

  const throwBadRequest = (message) => {
    const err = new Error(message);
    err.status = 400;
    throw err;
  };
  addParam(client_id);
  const { search, state, serviceName, priority } = query;

  if (search !== undefined) {
    if (typeof search !== "string" || search.trim() === "") {
      throwBadRequest("search must be a non-empty string");
    }
    const pattern = `%${search.trim()}%`;
    conditions.push(`(
            t.title ILIKE ${addParam(pattern)}
            OR t.description ILIKE ${addParam(pattern)}
        )`);
  }

  if (state !== undefined) {
    const normalizedState = String(state).toUpperCase();
    if (!VALID_STATES.includes(normalizedState)) {
      throwBadRequest("state must be included in " + VALID_STATES.join(", "));
    }
    conditions.push(`t.status = ${addParam(normalizedState)}`);
  }
  if (priority !== undefined) {
    const normalizedPriority = String(priority).toUpperCase();
    if (!VALID_PRIORITYS.includes(normalizedPriority)) {
      throwBadRequest(
        "priority must be included in " + VALID_PRIORITYS.join(", "),
      );
    }
    conditions.push(`t.priority = ${addParam(normalizedPriority)}`);
  }

  return {
    whereClause:
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
    params,
  };
}
// create ticket + history entry
router.post("/tickets", authenticateToken, async (req, res) => {
  if (req.user.role !== "MANAGER" && req.user.role !== "CLIENT") {
    return res.status(403).json({ error: "Access denied!" });
  }
  if (req.user.id !== Number(req.body.clientID)) {
    return res.status(403).json({ error: "Access denied!" });
  }

  const errors = validateNewTicketBody(req.body);
  if (errors.length > 0) {
    return res.status(400).json({ error: errors });
  }

  const { serviceID, clientID, title, desc, urgency } = req.body;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const id = await client.query(
      `INSERT INTO ticket (service_id, client_id, title, description, priority)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id`,
      [serviceID, clientID, title, desc, urgency],
    );
    await client.query(
      `INSERT INTO ticket_state_change (ticket_id, changed_by_id, old_status, new_status, notes)
            VALUES
                ($1, null, 'NEW', 'NEW', 'Ticket creation');`,
      [id.rows[0].id],
    );
    await client.query("COMMIT");
    return res.status(201).json({ id: id.rows[0].id });
  } catch (error) {
    await client.query("ROLLBACK");
    return res.status(500).json({ error: "Internal server error." });
  } finally {
    client.release();
  }
});
router.get("/tickets", authenticateToken, async (req, res) => {
  if (!(req.user.role === "MANAGER")) {
    return res.status(403).json({ error: "Access denied!" });
  }
  try {
    const response = await pool.query(
      `SELECT t.*, s.name, u.firstname as assignee_firstname, u.lastname as assignee_lastname 
             FROM ticket t LEFT JOIN service s on t.service_id = s.id
             LEFT JOIN users u ON t.assigned_id=u.id;`,
    );
    res.status(200).json(response.rows);
  } catch (err) {
    return res
      .status(500)
      .json({ error: "Database query failed: " + err.message });
  }
});
// get all tickets from specific client
router.get("/tickets/client/:clientID", authenticateToken, async (req, res) => {
  // input validation
  const clientID = Number(req.params.clientID);
  if (!Number.isInteger(clientID) || clientID < 0) {
    return res
      .status(400)
      .json({ error: "Client ID must be a non-negative integer!" });
  }
  if (req.user.id !== Number(req.params.clientID)) {
    return res.status(403).json({ error: "Access denied!" });
  }

  try {
    const { whereClause, params } = buildTicketFilters(clientID, req.query, [
      "t.client_id = $1",
    ]);
    let query = `SELECT t.*, s.name, u.firstname as assignee_firstname, u.lastname as assignee_lastname 
             FROM ticket t LEFT JOIN service s on t.service_id = s.id
             LEFT JOIN users u ON t.assigned_id=u.id
             ${whereClause}
             ORDER BY t.updated_at DESC`;
    const response = await pool.query(query, params);
    res.status(200).json(response.rows);
  } catch (err) {
    if (err.status === 400) {
      return res.status(400).json({ error: err.message });
    }
    return res
      .status(500)
      .json({ error: "Database query failed: " + err.message });
  }
});

// get all tickets from a specific service owner
router.get(
  "/tickets/assignee/:assigneeID",
  authenticateToken,
  async (req, res) => {
    // input validation
    const assigneeID = Number(req.params.assigneeID);
    if (!Number.isInteger(assigneeID) || assigneeID < 0) {
      return res
        .status(400)
        .json({ error: "Assignee ID must be a non-negative integer!" });
    }

    if (!(req.user.role === "SERVICE_OWNER" || req.user.role === "MANAGER")) {
      return res.status(403).json({ error: "Access denied!" });
    }

    try {
      const response = await pool.query(
        `SELECT t.*, s.name FROM ticket t LEFT JOIN service s 
            ON t.service_id = s.id
            WHERE t.assigned_id = $1
            ORDEr BY updated_at DESC;
            `,
        [req.params.assigneeID],
      );
      res.status(200).json(response.rows);
    } catch (err) {
      return res
        .status(500)
        .json({ error: "Database query failed: " + err.message });
    }
  },
);

// update ticket state
router.patch("/tickets/:id/:state", authenticateToken, async (req, res) => {
  // :id = ticket id
  // validate request body
  const errors = validateTicketStateChangeBody(
    req.body,
    req.params.state,
    Number(req.params.id),
    Number(req.user.id),
  );
  if (errors.length > 0) {
    return res.status(400).json({ error: errors });
  }

  const { notes } = req.body;
  const changedByID = req.user.id;
  const newState = req.params.state;
  const ticketID = req.params.id;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const oldState = await client.query(
      `SELECT status FROM ticket WHERE id = $1`,
      [ticketID],
    );

    // validate state change
    if (
      !validateStateChange(
        oldState.rows[0].status,
        req.params.state,
        req.user.role,
      )
    ) {
      return res
        .status(409)
        .json({ error: "invalid state transition (for this user role)" });
    }

    // create new ticket state change entry
    await client.query(
      `INSERT INTO ticket_state_change (ticket_id, changed_by_id, old_status, new_status, notes)
            VALUES
                ($1, $2, $3, $4, $5);`,
      [ticketID, changedByID, oldState.rows[0].status, newState, notes],
    );
    if (newState === "CLOSED") {
      await client.query(
        `UPDATE ticket
                SET status = $1, reason = $2, updated_at = (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT
                WHERE id = $3`,
        [newState, notes, ticketID],
      );
    } else if (newState === "RESOLVED") {
      await client.query(
        `UPDATE ticket
                SET status = $1, resolve_summary = $2, updated_at = (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT
                WHERE id = $3`,
        [newState, notes, ticketID],
      );
    } else {
      // modify ticket state
      await client.query(
        `UPDATE ticket
                SET status = $1, updated_at = (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT
                WHERE id = $2`,
        [newState, ticketID],
      );
    }
    await client.query("COMMIT");

    return res.status(201).json({ newState: newState });
  } catch (error) {
    await client.query("ROLLBACK");
    console.log(error);
    return res.status(500).json({ error: "Internal server error." });
  } finally {
    client.release();
  }
});

// update ticket assignee or unassigns
router.patch("/tickets/assigning/:id/", async (req, res) => {
  res.status(501).json({ error: "not yet implemented" });
});

// set a ticket's assignee to NULL
router.delete(
  "/tickets/assignee/:ticketID",
  authenticateToken,
  async (req, res) => {
    // input validation
    const ticketID = Number(req.params.ticketID);
    if (!Number.isInteger(ticketID) || ticketID < 0) {
      return res
        .status(400)
        .json({ error: "Ticket ID must be a non-negative integer!" });
    }
    if (!(req.user.role = "SERVICE_OWNER" || req.user.role === "MANAGER")) {
      return res.status(403).json({ error: "Access denied!" });
    }
    try {
      await pool.query(
        `UPDATE ticket
            SET assigned_id = NULL
            WHERE id = $1;`,
        [ticketID],
      );
    } catch (error) {
      console.log(error);
      return res.status(500).json({ error: "Internal server error." });
    }
  },
);

// get ticket history
router.get("/tickets/history/:id", authenticateToken, async (req, res) => {
  // input validation
  const ticketID = Number(req.params.id);
  if (!Number.isInteger(ticketID) || ticketID < 0) {
    return res
      .status(400)
      .json({ error: "Ticket ID must be a non-negative integer!" });
  }

  try {
    const response = await pool.query(
      `SELECT tsc.*, u.email FROM ticket_state_change tsc
            LEFT JOIN users u ON tsc.changed_by_id = u.id
            WHERE tsc.ticket_id = $1
            ORDER BY tsc.updated_at DESC;
            `,
      [req.params.id],
    );
    return res.status(200).json(response.rows);
  } catch (err) {
    return res
      .status(500)
      .json({ error: "Database query failed: " + err.message });
  }
});

// count the tickets with a certain assigned id, grouped by ticket status
router.get(
  "/tickets/workload/:assigneeID",
  authenticateToken,
  async (req, res) => {
    // input validation
    const assigneeID = Number(req.params.assigneeID);
    if (!Number.isInteger(assigneeID) || assigneeID < 0) {
      return res
        .status(400)
        .json({ error: "Assignee ID must be a non-negative integer!" });
    }

    if (req.user.role !== "SERVICE_OWNER") {
      return res.status(403).json({ error: "Access denied!" });
    }

    try {
      const counts = await pool.query(
        `SELECT
                status,
                COUNT(*) AS ticket_count
            FROM ticket
            WHERE status <> 'NEW'
            AND service_id IN (
                SELECT s.id
                FROM service s
                WHERE s.owner_id = $1
            )
            GROUP BY status
            ORDER BY status;`,
        [assigneeID],
      );
      return res.status(200).json(counts.rows);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  },
);

// get the last n ticket_status_change entries related to a service owner
router.get(
  "/tickets/news/:assigneeID/:amount",
  authenticateToken,
  async (req, res) => {
    // input validation
    const assigneeID = Number(req.params.assigneeID);
    const amount = Number(req.params.amount);
    if (!Number.isInteger(assigneeID) || assigneeID < 0) {
      return res
        .status(400)
        .json({ error: "Owner ID must be a non-negative integer!" });
    }
    if (!Number.isInteger(amount) || amount < 0) {
      return res
        .status(400)
        .json({ error: "Amount must be a non-negative integer!" });
    }

    if (amount > 50) {
      return res
        .status(400)
        .json({ error: "Maximum number of entries exceeded" });
    }

    if (req.user.role !== "SERVICE_OWNER") {
      return res.status(403).json({ error: "Access denied!" });
    }

    try {
      const changes = await pool.query(
        `SELECT
                s.new_status AS "newStatus",
                s.notes,
                s.updated_at AS "updatedAt",
                t.title AS "ticketName"
            FROM ticket_state_change s
            LEFT JOIN ticket t ON t.id = s.ticket_id
            WHERE t.assigned_id = $1
            ORDER BY s.updated_at DESC
            LIMIT $2`,
        [assigneeID, amount],
      );

      return res.status(200).json(changes.rows);
    } catch (error) {
      res.status(500).json({ error: "Internal server error" });
    }
  },
);

// keep at the bottom of the file!
// get a ticket based on its ID
router.get("/tickets/:ticketID", authenticateToken, async (req, res) => {
  const ticketID = Number(req.params.ticketID);
  if (!Number.isInteger(ticketID) || ticketID < 0) {
    return res
      .status(400)
      .json({ error: "Ticket ID must be a non-negative integer!" });
  }

  try {
    const tickets = await pool.query(
      `SELECT t.*
            FROM ticket t
            WHERE t.id = $1
            LIMIT 1;`,
      [ticketID],
    );

    if (tickets.rowCount <= 0) {
      return res.status(404).json({ error: "ticket not found" });
    }
    res.status(200).json(tickets.rows[0]);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
