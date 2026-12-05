const express = require('express');
const contentController = require('../controllers/content.controller');

const router = express.Router();

// Endpoint Publik Konten Dinamis
router.get('/home', contentController.getPublicHome);
router.get('/contact', contentController.getPublicContact);
router.get('/profiles', contentController.listPublicProfiles);
router.get('/profiles/:slug', contentController.getPublicProfileBySlug);
router.get('/map', contentController.getPublicMap);

module.exports = router;
