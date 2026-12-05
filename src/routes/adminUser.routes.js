const express = require('express');
const userController = require('../controllers/user.controller');
const { requireAuth, requireRole } = require('../middlewares/auth');

const router = express.Router();

// Khusus SUPERADMIN
router.use(requireAuth, requireRole('SUPERADMIN'));

router.get('/', userController.listUsers);
router.post('/', userController.createUser);
router.patch('/:id', userController.updateUser);
router.put('/:id', userController.updateUser);

module.exports = router;
