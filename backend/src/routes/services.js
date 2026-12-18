const express = require('express');
const router = express.Router();
const pool = require('../db');

// create service
router.post('/services', async (req, res) => {
    try {
        if (typeof req.body.name == "string" && req.body.name.trim() != ""
            && typeof req.body.desc == "string" && req.body.desc.trim() != "" &&
            typeof req.body.priority == "string" && req.body.priority.trim() != ""
            && Number.isInteger(req.body.cID) && req.body.cID > 0 &&
            typeof req.body.visible == "boolean" &&
            typeof req.body.available == "boolean" &&
            req.body.price > 0
            && Number.isInteger(req.body.oID) && req.body.oID > 0) {
            const service = await pool.query("SELECT * FROM service where name=$1", [req.body.name]);
            if (service.rowCount == 0) {
                const response = await pool.query(
                    `INSERT INTO service(owner_id, category_id, name, description, priority, price, available, visible)
            values ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [req.body.oID, req.body.cID, req.body.name, req.body.desc, req.body.priority, req.body.price, req.body.available, req.body.visible]
                );
                res.status(200).json({
                    message: "successful",
                    rowCount: response.rowCount
                });
            } else {
                res.status(409).json({
                    "message": "Already exists, please update it instead."
                });
            }
        }
        else {
            res.status(500).json({ message: "Not all body elements are available" })
        }
    } catch (err) {
        return res.status(500).json({ error: "Database query failed: " + err.message });
    }
});

// get all services
router.get('/services', async (req, res) => {
    try {
        const response = await pool.query(
            `SELECT * FROM service s`
        );
        res.status(200).json(response.rows);
    } catch (err) {
        return res.status(500).json({ error: "Database query failed: " + err.message });
    }
});

// update service
router.put('/services/:id', async (req, res) => {
    try {
        if (typeof req.body.name == "string" && req.body.name.trim() != ""
            && typeof req.body.desc == "string" && req.body.desc.trim() != "" &&
            typeof req.body.priority == "string" && req.body.priority.trim() != ""
            && Number.isInteger(req.body.cID) && req.body.cID > 0 &&
            typeof req.body.visible == "boolean" &&
            typeof req.body.available == "boolean" &&
            req.body.price > 0
            && Number.isInteger(req.body.oID) && req.body.oID > 0) {

            const response = await pool.query(
                `UPDATE service 
                    SET 
                        owner_id = $1, 
                        category_id = $2, 
                        name = $3, 
                        description = $4, 
                        priority = $5, 
                        price = $6, 
                        available = $7, 
                        visible = $8
                    WHERE id = $9;
                    `,
                [req.body.oID, req.body.cID, req.body.name, req.body.desc, req.body.priority, req.body.price, req.body.available, req.body.visible, req.params.id]
            );
            return res.status(200).json({
                message: "successful",
                rowCount: response.rowCount
            });

        }
        else {
            return res.status(500).json({ message: "Not all body elements are available" })
        }
    } catch (err) {
        return res.status(500).json({ error: "Database query failed: " + err.message });
    }
});

// delete service, set refs to null
router.delete('/services/:id', async (req, res) => {
    try {
        const response = await pool.query(`
        DELETE FROM service where id =$1 RETURNING *`,
            [req.params.id]);
        return res.status(200).json(response.rows);

    } catch (err) {
        return res.status(500).json({ error: "Database query failed: " + err.message });
    }
});

// get all categories
router.post('/services/categories', async (req, res) => {
    try {
        if (typeof req.body.title == "string" && req.body.title != "" && typeof req.body.desc == "string" && req.body.desc != "") {
            const serviceCategory = await pool.query("SELECT * FROM service_category where title=$1", [req.body.title]);
            if (serviceCategory.rowCount == 0) {
                const response = await pool.query(
                    `INSERT INTO service_category(title, description) 
            VALUES ($1, $2);`,
                    [req.body.title, req.body.desc]
                );
                res.status(200).json({
                    "message": "succesful",
                    "rowCount": response.rowCount,

                });
            } else {
                res.status(409).json({
                    "message": "Already exists, please update it instead."
                });
            }

        } else {
            res.status(500).json({
                "message": "title and desc are needed in the body",

            });
        }

    } catch (err) {
        return res.status(500).json({ error: "Database query failed: " + err.message });
    }
});
// get all categories
router.get('/services/categories', async (req, res) => {
    try {
        const response = await pool.query(
            `SELECT * FROM service_category sc`
        );
        return res.status(200).json(response.rows);
    } catch (err) {
        return res.status(500).json({ error: "Database query failed: " + err.message });
    }
});

module.exports = router;
