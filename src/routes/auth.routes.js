const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireAuth } = require('../middlewares/auth');
const { loginLimiter } = require('../middlewares/rateLimiter');

const router = express.Router();

// Publik
router.get('/captcha', authController.getCaptcha);
router.post('/login', loginLimiter, authController.login);

// Terproteksi (wajib sudah login)
router.get('/me', requireAuth, authController.getMe);
router.post('/logout', requireAuth, authController.logout);
router.put('/change-password', requireAuth, authController.changePassword);

module.exports = router;
