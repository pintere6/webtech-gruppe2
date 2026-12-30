const express = require('express');
const router = express.Router();
const pool = require('../db');
const VALID_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const authenticateToken = require('../middlewares/auth');

const isValidId = (id) => Number.isInteger(Number(id)) && Number(id) > 0;
async function rankServices(clientID) {
    // fallback rating of '3' if no ratings are found
    const result = await pool.query(
        `SELECT s.*, sc.title, (
            COUNT (DISTINCT t.id) *
            (COALESCE(AVG(r.rating), 3) / 5.0) + 1
        ) AS score
        FROM service s
        LEFT JOIN ticket t
            ON t.service_id = s.id
            AND t.client_id = $1
        LEFT JOIN rating r
            ON r.service_id = s.id
        LEFT JOIN service_category sc 
            ON s.category_id = sc.id
        GROUP BY s.id, sc.title
        ORDER BY score DESC
        LIMIT 5`,
        [clientID]
    );

    // {score, ...service}
    // ...service is all attributes that weren't already 'extracted'
    return result.rows.map(
        ({score, ...service}) => service
    );
}
const parseNumber = (value, name, minimum, maximum) => {
    const number = Number(value);
    if (
        value === undefined ||
        value === '' ||
        !Number.isFinite(number) ||
        number < minimum ||
        (maximum !== undefined && number > maximum)
    ) {
        const err = new Error(
            `${name} must be a number${maximum === undefined ? ` >= ${minimum}` : ` between ${minimum} and ${maximum}`}`
        );
        err.status = 400;
        throw err;
    }
    return number;
};

function buildServiceFilters(query, baseConditions = []) {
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

    const { search, category, rating, minPrice, maxPrice, available } = query;

    if (search !== undefined) {
        if (typeof search !== 'string' || search.trim() === '') {
            throwBadRequest('search must be a non-empty string');
        }
        const pattern = `%${search.trim()}%`;
        conditions.push(`(
            s.name ILIKE ${addParam(pattern)}
            OR s.description ILIKE ${addParam(pattern)}
        )`);
    }

    if (category !== undefined) {
        if (typeof category === 'string' && category.trim() !== '') {
            conditions.push(`sc.title ILIKE ${addParam(category.trim())}`);
        } else {
            throwBadRequest('category must be a valid title');
        }
    }

    let havingClause = '';
    if (rating !== undefined) {
        const minRating = parseNumber(rating, 'rating', 1, 5);
        havingClause = `HAVING COALESCE(AVG(r.rating), 0) >= ${addParam(minRating)}`;
    }

    const parsedMinPrice = minPrice !== undefined ? parseNumber(minPrice, 'minPrice', 0) : undefined;
    const parsedMaxPrice = maxPrice !== undefined ? parseNumber(maxPrice, 'maxPrice', 0) : undefined;

    if (parsedMinPrice !== undefined && parsedMaxPrice !== undefined && parsedMinPrice > parsedMaxPrice) {
        throw new Error("minPrice can't be bigger than maxPrice");
    }

    if (parsedMinPrice !== undefined) {
        conditions.push(`s.price >= ${addParam(parsedMinPrice)}`);
    }

    if (parsedMaxPrice !== undefined) {
        conditions.push(`s.price <= ${addParam(parsedMaxPrice)}`);
    }

    if (available !== undefined) {
        if (!['true', 'false'].includes(String(available).toLowerCase())) {
            throwBadRequest('available must be true or false');
        }
        conditions.push(`s.available = ${addParam(String(available).toLowerCase())}`);
    }

    return {
        whereClause: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
        havingClause,
        params
        };
}

function validateServiceBody(body) {
    const errors = [];

    if (!body || typeof body !== 'object') {
        return ['Request body is missing or invalid'];
    }

    if (typeof body.name !== 'string' || body.name.trim() === '') {
        errors.push('name must be a non-empty string');
    }

    if (typeof body.desc !== 'string' || body.desc.trim() === '') {
        errors.push('desc must be a non-empty string');
    }

    if (typeof body.priority !== 'string' || !VALID_PRIORITIES.includes(body.priority.trim().toUpperCase())) {
        errors.push(`priority must be one of: ${VALID_PRIORITIES.join(', ')}`);
    }

    if (!Number.isInteger(body.cID) || body.cID <= 0) {
        errors.push('cID must be a positive integer');
    }

    if (typeof body.visible !== 'boolean') {
        errors.push('visible must be a boolean');
    }

    if (typeof body.available !== 'boolean') {
        errors.push('available must be a boolean');
    }

    if (!Number.isFinite(body.price) || body.price <= 0) {
        errors.push('price must be a number greater than 0');
    }

    if (!Number.isInteger(body.oID) || body.oID <= 0) {
        errors.push('oID must be a positive integer');
    }

    return errors;
}

// create service
router.post('/services', authenticateToken, async (req, res) => {
    if (!(req.user.role === 'MANAGER')) {
        return res.status(403).json({error: 'Access denied!'});
    }
    try {
        let errors = validateServiceBody(req.body)
        if (errors.length == 0) {
          
                const response = await pool.query(
                    `INSERT INTO service(owner_id, category_id, name, description, priority, price, available, visible)
            values ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [req.body.oID, req.body.cID, req.body.name, req.body.desc, req.body.priority.toUpperCase(), req.body.price, req.body.available, req.body.visible]
                );
                res.status(200).json({
                    message: 'successful',
                    rowCount: response.rowCount
                });
            
        }
        else {
            res.status(400).json({ message: 'Invalid Input', error: errors })
        }
    } catch (err) {
        console.log({ error: 'Database query failed: ' + err.message })
        return res.status(500).json({ error: 'Internal Server error' });
    }
});

// get all services with filters
router.get('/services', authenticateToken, async (req, res) => {
    try {
        const { whereClause, havingClause, params } = buildServiceFilters(req.query, ['s.visible = true']);

        const response = await pool.query(
            `SELECT s.*, sc.title,
                    COALESCE(AVG(r.rating), 0)::float AS average_rating
             FROM service s
             LEFT JOIN service_category sc ON s.category_id = sc.id
             LEFT JOIN rating r ON r.service_id = s.id
             LEFT JOIN users owner ON owner.id = s.owner_id
             LEFT JOIN address owner_address ON owner_address.id = owner.address_id
             ${whereClause}
             GROUP BY s.id, sc.title
             ${havingClause}
             ORDER BY s.created_at DESC`,
            params
        );
        res.status(200).json(response.rows);
    } catch (err) {
        if (err.status === 400) {
            return res.status(400).json({ error: err.message });
        }
        console.log({ error: 'Database query failed: ' + err.message });
        return res.status(500).json({ error: 'Internal Server error' });
    }
});


// get all services of an owner
router.get('/services/owner/:ownerID', authenticateToken, async (req, res) => {
    // input validation
    const ownerID = Number(req.params.ownerID);
    if (!Number.isInteger(ownerID) || ownerID < 0) {
        return res.status(400).json({error: 'Owner ID must be a non-negative integer!'});
    }

    if (!(req.user.role === 'SERVICE_OWNER' || req.user.role === 'MANAGER')) {
        return res.status(403).json({error: 'Access denied!'});
    }

    try {
        const response = await pool.query(
        `SELECT s.*, sc.title, COALESCE(AVG(r.rating), 0)::float AS average_rating
         FROM service s
         LEFT JOIN service_category sc ON s.category_id = sc.id
         LEFT JOIN rating r ON r.service_id = s.id
         WHERE s.owner_id = $1
         GROUP BY s.id, sc.title`,
            [req.params.ownerID]
        );
        res.status(200).json(response.rows);
    } catch (err) {
        console.log({ error: 'Database query failed: ' + err.message })
        return res.status(500).json({ error: 'Internal Server error' });
    }
});

// update service
router.put('/services/:id', authenticateToken, async (req, res) => {
     if (!(req.user.role === 'MANAGER')) {
        return res.status(403).json({error: 'Access denied!'});
    }
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid ID' });
        }

        const user = await pool.query('SELECT id FROM service WHERE id=$1', [req.params.id]);
        if (user.rowCount != 0) {
             let errors = validateServiceBody(req.body)
        if (errors.length == 0) {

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
                    [req.body.oID, req.body.cID, req.body.name, req.body.desc, req.body.priority.toUpperCase(), req.body.price, req.body.available, req.body.visible, req.params.id]
                );
                return res.status(200).json({
                    message: 'successful',
                    rowCount: response.rowCount
                });

            }
            else {
            res.status(400).json({ message: 'Invalid Input', error: errors })
            }
        } else {
            return res.status(404).json({ message: 'Not found' })

        }
    } catch (err) {
        console.log({ error: 'Database query failed: ' + err.message })
        return res.status(500).json({ error: 'Internal Server error' });
    }
});

// delete service, set refs to null
router.delete('/services/:id', authenticateToken, async (req, res) => {
     if (!(req.user.role === 'MANAGER')) {
        return res.status(403).json({error: 'Access denied!'});
    }
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid ID' });
        }

        const response = await pool.query(`
        DELETE FROM service where id =$1 RETURNING *`,
            [req.params.id]);
        if (response.rows.length != 0) {
            return res.status(200).json(response.rows);
        } else {
            return res.status(404).json({ error: 'Not found' });

        }
    } catch (err) {
        console.log({ error: 'Database query failed: ' + err.message })
        return res.status(500).json({ error: 'Internal Server error' });
    }
});

// create category
router.post('/services/categories', authenticateToken, async (req, res) => {
     if (!(req.user.role === 'MANAGER')) {
        return res.status(403).json({error: 'Access denied!'});
    }
    try {
        if (typeof req.body.title == 'string' && req.body.title != '' &&
            typeof req.body.desc == 'string' && req.body.desc != '') {
            const serviceCategory = await pool.query('SELECT * FROM service_category where title=$1', [req.body.title]);
            if (serviceCategory.rowCount == 0) {
                const response = await pool.query(
                    `INSERT INTO service_category(title, description) 
            VALUES ($1, $2);`,
                    [req.body.title, req.body.desc]
                );
                res.status(200).json({
                    'message': 'succesful',
                    'rowCount': response.rowCount,

                });
            } else {
                res.status(409).json({
                    'message': 'Already exists, please update it instead.'
                });
            }

        } else {
            res.status(400).json({
                'message': 'title and desc are needed in the body',

            });
        }

    } catch (err) {
        console.log({ error: 'Database query failed: ' + err.message })
        return res.status(500).json({ error: 'Internal Server error' });
    }
});

// get all categories
router.get('/services/categories',authenticateToken, async (req, res) => {
    try {
        const response = await pool.query(
            `SELECT * FROM service_category sc`
        );
        return res.status(200).json(response.rows);
    } catch (err) {
        console.log({ error: 'Database query failed: ' + err.message })
        return res.status(500).json({ error: 'Internal Server error' });
    }
});

// update category
router.put('/services/categories/:id', authenticateToken, async (req, res) => {
     if (!(req.user.role === 'MANAGER')) {
        return res.status(403).json({error: 'Access denied!'});
    }
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid ID' });
        }

        const category = await pool.query('SELECT id FROM service_category WHERE id=$1', [req.params.id]);
        if (category.rowCount != 0) {
            if (typeof req.body.title == 'string' && req.body.title.trim() != '' &&
                typeof req.body.desc == 'string' && req.body.desc.trim() != '') {

                const response = await pool.query(
                    `UPDATE service_category 
                    SET 
                        title = $1, 
                        description = $2
                    WHERE id = $3;`,
                    [req.body.title, req.body.desc, req.params.id]
                );
                return res.status(200).json({
                    message: 'successful',
                    rowCount: response.rowCount
                });
            } else {
                return res.status(400).json({ message: 'title and desc are needed in the body' });
            }
        } else {
            return res.status(404).json({ message: 'Not found' });
        }
    } catch (err) {
        console.log({ error: 'Database query failed: ' + err.message })
        return res.status(500).json({ error: 'Internal Server error' });
    }
});

// delete category
router.delete('/services/categories/:id', async (req, res) => {
     if (!(req.user.role === 'MANAGER')) {
        return res.status(403).json({error: 'Access denied!'});
    }
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid ID' });
        }

        const response = await pool.query(
            `DELETE FROM service_category WHERE id = $1 RETURNING *`,
            [req.params.id]
        );
        if (response.rows.length != 0) {
            return res.status(200).json(response.rows);
        } else {
            return res.status(404).json({ error: 'Not found' });
        }
    } catch (err) {
        console.log({ error: 'Database query failed: ' + err.message })
        return res.status(500).json({ error: 'Internal Server error' });
    }
});



/*
Get top five recommended services for a client. Each Service gets assigned a 'score', which is
[the number of times the client has used this service] * [average rating / 5] +1
*/
router.get('/services/recommended/:clientID', authenticateToken, async (req, res) => {
    // input validation
    const clientID = Number(req.params.clientID);
    if (!Number.isInteger(clientID) || clientID < 0) {
        return res.status(400).json({error: 'Client ID must be a non-negative integer!'});
    }

    if (req.user.role !== 'CLIENT') {
        return res.status(403).json({error: 'Access denied!'});
    }

    try {
        const ranked = await rankServices(clientID);
        res.status(200).json(ranked);
    } catch (err) {
        console.log({ error: 'Database query failed: ' + err.message })
        return res.status(500).json({ error: 'Internal Server error' });
    }
});

module.exports = router;
