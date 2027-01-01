// backend/src/dashboard/utils/metricsCalculator.js
// Single source of truth for every derived number the dashboard shows.
// Mirrors the enums actually used in JoiningPage.jsx / User.js —
// goal: lose_fat | build_muscle | maintain
// activityLevel: beginner | intermediate | advanced
// (Frontend's old estimateCalories() in PostLoginHomePage.jsx becomes
// redundant once that page reads from this via /api/dashboard/glimpse —
// left in place there as a fallback until MetricsContext lands.)

const ACTIVITY_MULT = { beginner: 1.3, intermediate: 1.5, advanced: 1.7 };
const GOAL_CAL_MULT = { lose_fat: 0.85, build_muscle: 1.12, maintain: 1.0 };
const STEP_GOAL = { beginner: 8000, intermediate: 11000, advanced: 14000 };

function bmr({ weight, height, age, gender }) {
  const base = 10 * weight + 6.25 * height - 5 * age;
  return gender === 'male' ? base + 5 : base - 161;
}

// Average stride length ≈ height(cm) × 0.415, converted to km per step.
function strideKm(heightCm) {
  const strideM = (heightCm * 0.415) / 100;
  return strideM / 1000;
}

function computeUserMetrics(user, todayMetric = null, weekMetrics = []) {
  const activityMult = ACTIVITY_MULT[user.activityLevel] || 1.4;
  const goalMult = GOAL_CAL_MULT[user.goal] || 1.0;
  const base = bmr(user);
  const tdee = base * activityMult;
  const calorieTarget = Math.round(tdee * goalMult);

  const proteinPerKg = user.goal === 'build_muscle' ? 2.0 : 1.7;
  const proteinTarget = Math.round(proteinPerKg * user.weight);
  const fatCalories = calorieTarget * 0.25;
  const proteinCalories = proteinTarget * 4;
  const carbTarget = Math.max(0, Math.round((calorieTarget - proteinCalories - fatCalories) / 4));

  const waterTargetMl = Math.round(user.weight * 35);
  const stepGoal = STEP_GOAL[user.activityLevel] || 10000;
  const restingHeartRate = (user.gender === 'male' ? 70 : 75) - (user.activityLevel === 'advanced' ? 5 : 0);

  const weeklyKgDelta = ((calorieTarget - tdee) * 7) / 7700;

  const caloriesBurnedToday = todayMetric?.caloriesBurned || Math.round(calorieTarget * 0.15);
  const proteinToday = todayMetric?.proteinG || 0;
  const carbsToday = todayMetric?.carbsG || 0;
  const waterToday = todayMetric?.waterMl || 0;
  const stepsToday = todayMetric?.steps || 0;
  // Distance is derived from steps × stride length — never logged directly.
  const distanceToday = Math.round(stepsToday * strideKm(user.height) * 100) / 100;

  const overallPercent = Math.min(
    100,
    Math.round(
      ((stepsToday / stepGoal) * 0.4 + (waterToday / waterTargetMl) * 0.3 + (caloriesBurnedToday / calorieTarget) * 0.3) *
        100
    )
  );

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const byDate = {};
  weekMetrics.forEach((m) => {
    byDate[m.date] = m;
  });
  const weeklyBars = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const m = byDate[dateStr];
    const pct = m ? Math.min(100, Math.round((m.steps / stepGoal) * 100)) : 0;
    weeklyBars.push({ day: dayLabels[d.getDay()], date: dateStr, percent: pct });
  }

  return {
    bmr: Math.round(base),
    tdee: Math.round(tdee),
    calorieTarget,
    proteinTarget,
    carbTarget,
    waterTargetMl,
    stepGoal,
    restingHeartRate,
    weeklyKgDelta: Math.round(weeklyKgDelta * 100) / 100,
    today: {
      caloriesBurned: caloriesBurnedToday,
      proteinG: proteinToday,
      carbsG: carbsToday,
      waterMl: waterToday,
      steps: stepsToday,
      distanceKm: distanceToday,
    },
    overallPercent,
    weeklyBars,
  };
}

module.exports = { computeUserMetrics, bmr, ACTIVITY_MULT, GOAL_CAL_MULT, STEP_GOAL };
