// backend/src/workouts/routes/workouts.js
const express = require('express');
const router = express.Router();
const { requireAuth } = require('../../middleware/auth');
const workoutController = require('../controllers/workoutController');

router.get('/today', requireAuth, workoutController.getToday);
router.get('/week', requireAuth, workoutController.getWeek);
router.get('/day/:date', requireAuth, workoutController.getDay);
router.get('/library', requireAuth, workoutController.getLibrary);
router.post('/complete/:slug', requireAuth, workoutController.toggleComplete);

module.exports = router;


