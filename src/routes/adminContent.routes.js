const express = require('express');
const contentController = require('../controllers/content.controller');
const { requireAuth, requireRole } = require('../middlewares/auth');

const router = express.Router();

// Semua endpoint admin konten wajib login sebagai SUPERADMIN atau EDITOR
router.use(requireAuth, requireRole('SUPERADMIN', 'EDITOR'));

// Home & Contact (Singleton)
router.put('/home', contentController.updateHome);
router.put('/contact', contentController.updateContact);

// Profiles (Sejarah, Potensi, LPM, Karang Taruna)
router.get('/profiles', contentController.listAdminProfiles);
router.post('/profiles', contentController.createProfile);
router.put('/profiles/:id', contentController.updateProfile);
router.delete('/profiles/:id', contentController.deleteProfile);

// Map & Map Locations (Interest Points / Bangunan)
router.put('/map', contentController.updateMap);
router.get('/map/locations', contentController.listAdminLocations);
router.post('/map/locations', contentController.createLocation);
router.put('/map/locations/:id', contentController.updateLocation);
router.delete('/map/locations/:id', contentController.deleteLocation);

module.exports = router;
