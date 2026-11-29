const express = require('express');
const mediaController = require('../controllers/media.controller');
const { requireAuth, requireRole } = require('../middlewares/auth');
const { uploadSingleImage } = require('../middlewares/upload');

const router = express.Router();

// Semua endpoint media hanya untuk admin yang sudah login
router.use(requireAuth, requireRole('SUPERADMIN', 'EDITOR'));

router.get('/', mediaController.listMedia);
router.post('/upload', uploadSingleImage('file'), mediaController.uploadMedia);
router.delete('/:id', mediaController.deleteMedia);

module.exports = router;
