// backend/src/workouts/controllers/workoutController.js
const { User } = require('../../accounts/models/User');
const { Exercise } = require('../models/Exercise');
const { Workout } = require('../models/Workout');
const { generateTodayWorkout, generateWeekPlan, mondayOf } = require('../utils/calculations');

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Shared by getToday/getDay/getWeek — every read-path here needs the same
// two things (the user's profile, the exercise library) before it can call
// into calculations.js, so this is the one place that fetches them.
async function loadUserAndExercises(userId) {
  const [user, exercises] = await Promise.all([User.getById(userId), Exercise.getAll()]);
  return { user, exercises };
}

const workoutController = {
  // GET /api/workouts/today — the "Apple Music now-playing" payload: today's
  // full exercise queue plus which ones are already checked off.
  getToday: async (req, res) => {
    try {
      const { user, exercises } = await loadUserAndExercises(req.userId);
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });

      const date = todayStr();
      const completedSlugs = await Workout.getCompletedSlugs(req.userId, date);
      const plan = generateTodayWorkout(user, exercises, completedSlugs, new Date());

      res.json({ success: true, date, ...plan });
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, message: 'Failed to load today\'s workout' });
    }
  },

  // GET /api/workouts/day/:date — same shape as getToday, for any date
  // (past or future). This is what the Train page loads when it's opened
  // from a Schedule day pick (?date=2026-08-21) instead of the default
  // "today" landing — same generator, same fields, so the player doesn't
  // need to know or care whether it's showing today's session or one the
  // user jumped to from Schedule.
  getDay: async (req, res) => {
    try {
      const { date } = req.params;
      if (!DATE_RE.test(date)) {
        return res.status(400).json({ success: false, message: 'date must be YYYY-MM-DD' });
      }

      const { user, exercises } = await loadUserAndExercises(req.userId);
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });

      const completedSlugs = await Workout.getCompletedSlugs(req.userId, date);
      const plan = generateTodayWorkout(user, exercises, completedSlugs, new Date(date));

      res.json({ success: true, date, isToday: date === todayStr(), ...plan });
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, message: 'Failed to load that day\'s workout' });
    }
  },

  // GET /api/workouts/week?start=YYYY-MM-DD — the Schedule page's data
  // source: 7 days, Monday through Sunday, each shaped exactly like
  // getToday/getDay's payload (full exercise list included, not just a
  // summary) so Schedule's expand-to-preview and its "Start" button need
  // nothing beyond what this one call already returned. `start` is
  // optional and snaps to the Monday of whatever week it falls in; with no
  // query param at all, defaults to the current week.
  getWeek: async (req, res) => {
    try {
      const rawStart = req.query.start;
      if (rawStart && !DATE_RE.test(rawStart)) {
        return res.status(400).json({ success: false, message: 'start must be YYYY-MM-DD' });
      }
      const weekStart = mondayOf(rawStart || todayStr());
      const weekEnd = (() => {
        const d = new Date(weekStart);
        d.setDate(d.getDate() + 6);
        return d.toISOString().slice(0, 10);
      })();

      const { user, exercises } = await loadUserAndExercises(req.userId);
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });

      const completedByDate = await Workout.getCompletedSlugsForRange(req.userId, weekStart, weekEnd);
      const days = generateWeekPlan(user, exercises, completedByDate, weekStart);

      res.json({ success: true, weekStart, weekEnd, today: todayStr(), days });
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, message: 'Failed to load this week\'s schedule' });
    }
  },

  // POST /api/workouts/complete/:slug?date=YYYY-MM-DD — toggles one
  // exercise done/not-done for the given date. `date` defaults to today
  // when omitted, which is all /today's own player ever needed — but once
  // Train can also display an arbitrary day (opened from Schedule via
  // ?date=), completion has to log against THAT date, not whatever day
  // the server happens to think "today" is, or a completion recorded
  // while looking at next Friday's plan would silently attach to today
  // instead.
  toggleComplete: async (req, res) => {
    try {
      const { slug } = req.params;
      if (!slug) return res.status(400).json({ success: false, message: 'Exercise slug is required' });

      const date = req.query.date && DATE_RE.test(req.query.date) ? req.query.date : todayStr();
      const result = await Workout.toggleComplete(req.userId, date, slug);
      res.json({ success: true, date, ...result });
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, message: 'Failed to update exercise status' });
    }
  },

  // GET /api/workouts/library — the full 37-exercise reference list, so the
  // frontend can offer "Swap" alternatives within the same category. Swaps
  // are session-only (today's page state, never persisted — see decision
  // log), so this is the only backend involvement Swap needs; nothing is
  // written when a user swaps.
  getLibrary: async (req, res) => {
    try {
      const exercises = await Exercise.getAll();
      res.json({ success: true, exercises });
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, message: 'Failed to load exercise library' });
    }
  },
};

module.exports = workoutController;


