const express = require('express');
const router = express.Router();
const pool = require('../db');
const argon2 = require('argon2');

// user login
router.post('/users/login', async (req, res) => {
    //res.status(501).json({error: "not yet implemented"});

    // input validation
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || email === '' || 
        typeof password !== 'string' || password === '') {

        return res.status(400).json({error: 'Email and password are required!'});
    }

    // db query
    try {
        const result = await pool.query(
            `SELECT id, hashed_pw, role
                FROM users
                WHERE email = $1`,
                [email]
        );

        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({error: "Invalid email or password!"});
        }

        // verify password
        const validPassword = await argon2.verify(user.hashed_pw, password);

        if (!validPassword){
            return res.status(401).json({error: "Invalid email or password!"});
        }

        return res.status(200).json({id: user.id, role: user.role});

    } catch (error) {
        return res.status(500).json({error: "Internal server error."});
    }
});

// create user
router.post('/users', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// get user info
router.get('/users/:id', async (req, res) => {
    try {
        let userInfo = await pool.query(
            `SELECT u.email, u.role, u.created_at, u.firstname, u.lastname, u.address_id
            FROM users u WHERE u.id = $1`,
            [req.params.id]
        );
        userInfo = userInfo.rows[0];

        const userAddressResponse = await pool.query(
            `SELECT a.country, a.province, a.street, a.house_nr, a.room_nr, floor
            FROM address a
            WHERE a.id = $1`,
            [userInfo.address_id]
        );

        delete userInfo.address_id;
        userInfo.address = userAddressResponse.rows[0];

        return res.status(200).json(userInfo);

    } catch (err) {
        return res.status(500).json({error: "Database query failed: " + err.message})
    }
});

// update user info
router.put('/users/:id', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// reset password
router.patch('/users/:id', async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

module.exports = router;