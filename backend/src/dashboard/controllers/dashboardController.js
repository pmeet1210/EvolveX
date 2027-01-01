// backend/src/dashboard/controllers/dashboardController.js
const { User } = require('../../accounts/models/User');
const { Progress, todayStr } = require('../models/Progress');
const { computeUserMetrics } = require('../utils/metricsCalculator');

const DEFAULT_CHALLENGES = [
  { title: 'Daily step goal', targetValue: 7, unit: 'days hit' },
  { title: 'Hit water target', targetValue: 7, unit: 'days hit' },
  { title: 'Log every workout', targetValue: 4, unit: 'sessions' },
];

async function buildOverview(userId) {
  const user = await User.getById(userId);
  if (!user) throw new Error('User not found');

  await Progress.seedWeeklyChallenges(userId, DEFAULT_CHALLENGES);

  let [today, week, challenges] = await Promise.all([
    Progress.getToday(userId),
    Progress.getRange(userId, 7),
    Progress.getChallenges(userId),
  ]);

  // First visit today, nothing logged yet — seed a gentle non-zero starting
  // point (~25% of target) derived from this user's own goals, not a random
  // number. The instant they log anything real, this same row gets
  // overwritten by upsertToday — no separate "fake vs real" state to track.
  if (!today) {
    const baseline = computeUserMetrics(user, null, week);
    today = await Progress.upsertToday(userId, {
      steps: Math.round(baseline.stepGoal * 0.22),
      waterMl: Math.round(baseline.waterTargetMl * 0.25),
      caloriesBurned: Math.round(baseline.calorieTarget * 0.18),
      proteinG: Math.round(baseline.proteinTarget * 0.2),
      carbsG: Math.round(baseline.carbTarget * 0.2),
    });
    week = await Progress.getRange(userId, 7);
  }

  const metrics = computeUserMetrics(user, today, week);

  return {
    user: {
      firstName: user.firstName,
      lastName: user.lastName,
      age: user.age,
      gender: user.gender,
      height: user.height,
      weight: user.weight,
      goal: user.goal,
      activityLevel: user.activityLevel,
      bmi: user.bmi,
      profilePicture: user.profilePicture,
    },
    metrics,
    challenges,
  };
}

const dashboardController = {
  getOverview: async (req, res) => {
    try {
      const payload = await buildOverview(req.userId);
      res.json({ success: true, ...payload });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Slim payload for PostLoginHomePage's "03 PROGRESS" glimpse
  getGlimpse: async (req, res) => {
    try {
      const { metrics } = await buildOverview(req.userId);
      res.json({
        success: true,
        overallPercent: metrics.overallPercent,
        calorieTarget: metrics.calorieTarget,
        caloriesBurnedToday: metrics.today.caloriesBurned,
        weeklyKgDelta: metrics.weeklyKgDelta,
      });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  updateMetrics: async (req, res) => {
    try {
      const allowedFields = ['height', 'weight', 'goal', 'activityLevel'];
      const updates = {};
      Object.keys(req.body).forEach((k) => {
        if (allowedFields.includes(k)) updates[k] = req.body[k];
      });
      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ success: false, message: 'No valid fields to update' });
      }
      await User.update(req.userId, updates);
      const payload = await buildOverview(req.userId);
      res.json({ success: true, ...payload });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  logToday: async (req, res) => {
    try {
      await Progress.upsertToday(req.userId, req.body);
      const payload = await buildOverview(req.userId);
      res.json({ success: true, ...payload });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  getChallenges: async (req, res) => {
    try {
      const challenges = await Progress.getChallenges(req.userId);
      res.json({ success: true, challenges });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  updateChallenge: async (req, res) => {
    try {
      const { id } = req.params;
      const { currentValue } = req.body;
      const result = await Progress.updateChallenge(req.userId, id, currentValue);
      res.json({ success: true, challenge: result });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  },
};

module.exports = dashboardController;
