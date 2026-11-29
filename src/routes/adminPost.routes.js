const express = require('express');
const postController = require('../controllers/post.controller');
const { requireAuth, requireRole } = require('../middlewares/auth');

const router = express.Router();

// Semua endpoint admin berita wajib login sebagai SUPERADMIN atau EDITOR
router.use(requireAuth, requireRole('SUPERADMIN', 'EDITOR'));

router.get('/', postController.listAdminPosts);
router.get('/:id', postController.getAdminPostById);
router.post('/', postController.createPost);
router.put('/:id', postController.updatePost);
router.patch('/:id', postController.updatePost);
router.delete('/:id', postController.deletePost);

module.exports = router;
