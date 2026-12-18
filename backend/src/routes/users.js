const express = require('express');
const router = express.Router();
const pool = require('../db');
const argon2 = require('argon2');
const jwt = require('jsonwebtoken');

const authenticateToken = require('../middlewares/auth');

// user login
router.post('/users/login', async (req, res) => {
    //res.status(501).json({error: "not yet implemented"});

    // input validation
    const {email, password} = req.body ?? {};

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

        // generate JWT
        const token = jwt.sign(
            {id: user.id, role: user.role},
            process.env.JWT_SECRET,
            {expiresIn: '1h', algorithm: 'HS256'}
        );

        return res.status(200).json({token});

    } catch (error) {
        return res.status(500).json({error: "Internal server error."});
    }
});

// create user
router.post('/users', async (req, res) => {
    //res.status(501).json({error: "not yet implemented"});

    // input validation
    const {email, password, firstname, lastname, question_id, answer} = req.body ?? {};

    if (typeof email !== 'string' || email === '' ||
        typeof password !== 'string' || password === '' ||
        typeof firstname !== 'string' || firstname === '' ||
        typeof lastname !== 'string' || lastname === '' ||
        !Number.isInteger(question_id) || question_id <= 0 ||
        typeof answer !== 'string' || answer === '') {

        return res.status(400).json({error: 'All fields are required and must be valid!'}); 
    }
    
    // validate field lengths
    if (email.length > 100 || firstname.length > 100 || lastname.length > 100) {

        return res.status(400).json({
            error: 'Maximum number of characters exceeded!'
        });
    }

    // validate password length
    if (password.length < 6){
        return res.status(400).json({error: "Password must be at least 6 characters long!"});
    }

    // db query
    try {
        const result = await pool.query(
            `SELECT id
            FROM users
            WHERE email = $1`,
            [email]
        );

        if (result.rows.length > 0) {
            return res.status(409).json({error: 'Email already registered!'});
        }

        // hash password and security answer
        const hashedPassword = await argon2.hash(password);
        const hashedAnswer = await argon2.hash(answer);

        // insert user
        const newUser = await pool.query(
            `INSERT INTO users (email, hashed_pw, firstname, lastname)
            VALUES ($1, $2, $3, $4)
            RETURNING id`,
            [email, hashedPassword, firstname, lastname]
        );

        // insert security answer
        await pool.query(
            `INSERT INTO user_question (user_id, question_id, correct_answer)
            VALUES ($1, $2, $3)`,
            [newUser.rows[0].id, question_id, hashedAnswer]
        );
        
        return res.status(201).json({id: newUser.rows[0].id});

    } catch (error) {
        return res.status(500).json({error: 'Internal server error.'});
    }
});

// get all security questions
router.get('/security-questions', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, question_text
             FROM security_question
             ORDER BY id`
        );

        return res.status(200).json(result.rows);

    } catch (error) {
        return res.status(500).json({error: 'Internal server error.'});
    }
});

// get users security question
router.get('/users/security-question', async (req, res) => {

    const {email} = req.query;

    if (typeof email !== 'string' || email === '') {
        return res.status(400).json({error: 'Email is required!'});
    }

    try {
        const result = await pool.query(
            `SELECT u.id AS user_id,
                    sq.id AS question_id,
                    sq.question_text
            FROM users u
            JOIN user_question uq ON u.id = uq.user_id
            JOIN security_question sq ON uq.question_id = sq.id
            WHERE u.email = $1`,
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({error: 'Security question not found!'});
        }

        return res.status(200).json(result.rows[0]);

    } catch (error) {
        return res.status(500).json({error: 'Internal server error.'});
    }
});

// get user info
router.get('/users/:id', authenticateToken, async (req, res) => {

    // check authorization
    if (req.user.id !== Number(req.params.id)) {
        return res.status(403).json({error: 'Access denied!'});
    }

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
router.put('/users/:id', authenticateToken, async (req, res) => {
    res.status(501).json({error: "not yet implemented"});
});

// reset password
router.patch('/users/:id', async (req, res) => {
    //res.status(501).json({error: "not yet implemented"});

    // input validation
    const id = Number(req.params.id);
    const {question_id, answer, newPassword} = req.body ?? {};

    if (!Number.isInteger(id) || id <= 0 ||
        !Number.isInteger(question_id) || question_id <= 0 ||
        typeof answer !== 'string' || answer === '' ||
        typeof newPassword !== 'string' || newPassword === '') {

        return res.status(400).json({error: 'All fields are required and must be valid!'});
    }

    // validate password length
    if (newPassword.length < 6) {
        return res.status(400).json({
            error: 'Password must be at least 6 characters long!'
        });
    }

    try {
        // get security answer
        const result = await pool.query(
            `SELECT correct_answer
             FROM user_question
             WHERE user_id = $1 AND question_id = $2`,
            [id, question_id]
        );

        const userQuestion = result.rows[0];

        if (!userQuestion) {
            return res.status(401).json({error: 'Invalid security answer!'});
        }

        // verify security answer
        const validAnswer = await argon2.verify(userQuestion.correct_answer, answer);

        if (!validAnswer) {
            return res.status(401).json({error: 'Invalid security answer!'});
        }

        // hash new password
        const hashedPassword = await argon2.hash(newPassword);

        // update password
        const updateResult = await pool.query(
            `UPDATE users
             SET hashed_pw = $1
             WHERE id = $2`,
            [hashedPassword, id]
        );

        if (updateResult.rowCount !== 1) {
            return res.status(404).json({error: 'User not found!'});
        }

        return res.status(200).json({message: 'Password successfully updated!'});

    } catch (error) {
        return res.status(500).json({error: 'Internal server error.'});
    }
});

module.exports = router;