const express = require('express');
const postController = require('../controllers/post.controller');

const router = express.Router();

// Endpoint Publik Berita (untuk masyarakat umum)
router.get('/', postController.listPublicPosts);
router.get('/:slug', postController.getPublicPostBySlug);

module.exports = router;
