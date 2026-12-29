const express = require("express");
const router = express.Router();
const pool = require("../db");
const authenticateToken = require("../middlewares/auth");

// get priorities
router.get("/priorities", authenticateToken, async (req, res) => {
    try {
        const response = await pool.query(
            `SELECT unnest(enum_range(NULL::priorities)) AS value;`
        );
        let counter = 1;
        const priorities = response.rows.map((row, index) => ({id: index+1, value: row.value}));

        res.status(200).json({priorities });

    } catch (error) {
        return res.status(500).json({error: "Internal server error"});
    }

});
router.get("/states", authenticateToken, async (req, res) => {
    try {
       const response = await pool.query(
            `SELECT unnest(enum_range(NULL::states)) AS value;`
        );

        const states = response.rows.map((row, index) =>  ({id: index+1, value: row.value}));

        res.status(200).json({ states });

    } catch (error) {
        return res.status(500).json({error: "Internal server error"});
    }

});

module.exports = router;
