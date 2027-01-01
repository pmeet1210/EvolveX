// backend/src/dashboard/routes/dashboard.js
const express = require('express');
const router = express.Router();
const { requireAuth } = require('../../middleware/auth');
const dashboardController = require('../controllers/dashboardController');

router.get('/overview', requireAuth, dashboardController.getOverview);
router.get('/glimpse', requireAuth, dashboardController.getGlimpse);
router.put('/metrics', requireAuth, dashboardController.updateMetrics);
router.post('/log', requireAuth, dashboardController.logToday);
router.get('/challenges', requireAuth, dashboardController.getChallenges);
router.put('/challenges/:id', requireAuth, dashboardController.updateChallenge);

module.exports = router;
