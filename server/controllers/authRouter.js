const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');

// Khai báo các đường dẫn API
router.post('/register', register); // POST /api/auth/register
router.post('/login', login);       // POST /api/auth/login

module.exports = router;