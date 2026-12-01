const express = require('express');
const router = express.Router();
const { register, login, createGuest, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { requireDB } = require('../config/db');

router.post('/register', requireDB, register);
router.post('/login', requireDB, login);
router.post('/guest', createGuest);
router.get('/me', requireDB, protect, getMe);

module.exports = router;
