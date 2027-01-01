// backend/src/workouts/utils/calculations.js
// Deterministic workout-plan generator. Mirrors dashboard/utils/metricsCalculator.js
// in spirit: pure function, single source of truth, same enums —
// goal: lose_fat | build_muscle | maintain
// activityLevel: beginner | intermediate | advanced
//
// No plan is ever stored — the same (user, date) always produces the same
// plan, so there's nothing to keep in sync. Only completion state is
// persisted (see models/Workout.js).

// Which split-day type activityLevel puts on each day of the week.
// Index 0 = Sunday ... 6 = Saturday, matching JS Date#getDay().
const SPLIT_BY_LEVEL = {
  beginner: ['rest', 'fullbody', 'rest', 'fullbody', 'rest', 'fullbody', 'rest'],
  intermediate: ['rest', 'upper', 'lower', 'rest', 'upper', 'lower', 'rest'],
  advanced: ['rest', 'push', 'pull', 'legs', 'push', 'pull', 'legs'],
};

const DAY_LABELS = {
  rest: 'Rest Day',
  fullbody: 'Full Body',
  upper: 'Upper Body',
  lower: 'Lower Body',
  push: 'Push Day',
  pull: 'Pull Day',
  legs: 'Leg Day',
};

// Which exercise categories (see models/Exercise.js) feed each split-day
// type, and how many exercises to pull from each. Cardio is intentionally
// NOT listed here — it's appended separately, only for goal = lose_fat,
// so it never competes with strength-day category counts below.
const DAY_RECIPE = {
  fullbody: [['chest', 1], ['back', 1], ['legs', 1], ['shoulders', 1], ['core', 1]],
  upper: [['chest', 1], ['back', 1], ['shoulders', 1], ['biceps', 1], ['triceps', 1]],
  lower: [['legs', 3], ['core', 2]],
  push: [['chest', 2], ['shoulders', 2], ['triceps', 2]],
  pull: [['back', 3], ['biceps', 2]],
  legs: [['legs', 4], ['core', 1]],
};

// Goal shapes volume, not exercise choice — matches metricsCalculator's
// pattern of goal only ever multiplying/adjusting numbers, never picking
// different underlying logic paths.
const GOAL_VOLUME = {
  lose_fat: { sets: 3, reps: '15' },
  build_muscle: { sets: 4, reps: '8-10' },
  maintain: { sets: 3, reps: '12' },
};

function isoWeekNumber(d) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
}

// Monday <= d, as a YYYY-MM-DD string — the week-view endpoint's default
// range start. JS Date#getDay() is 0=Sun..6=Sat, so Monday is day 1; Sunday
// (day 0) needs to roll back 6 days instead of -1.
function mondayOf(d) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  return dateStr(date);
}

function dateStr(d) {
  return new Date(d).toISOString().slice(0, 10);
}

// Rough session-length estimate, purely for display ("~48 min") — never
// used for anything load-bearing. Reps-tracked exercises get a flat
// per-set estimate (time under tension + transition) plus their own rest
// interval repeated per set when restRequired; duration-tracked exercises
// (including cardio) just use their actual seconds directly.
const SECONDS_PER_SET = 45;
function estimateMinutes(planExercises) {
  const totalSeconds = planExercises.reduce((sum, ex) => {
    if (ex.trackingType === 'duration') {
      const [amount] = String(ex.reps).match(/\d+/) || [0];
      const isMinutes = /min/.test(ex.reps);
      return sum + Number(amount) * (isMinutes ? 60 : 1);
    }
    const setSeconds = ex.sets * SECONDS_PER_SET;
    const restSeconds = ex.restRequired ? ex.restSeconds * Math.max(ex.sets - 1, 0) : 0;
    return sum + setSeconds + restSeconds;
  }, 0);
  return Math.max(Math.round(totalSeconds / 60), planExercises.length ? 5 : 0);
}

// Picks `count` items from a category's pool, rotating the starting index
// by ISO week number so the same weekday shows some variety week over week
// — deterministic (no randomness), so a page refresh never changes today's
// plan, but week 5's Push Day isn't identical to week 1's.
function pickFromCategory(exercisesByCategory, category, count, weekNum) {
  const pool = exercisesByCategory[category] || [];
  if (pool.length === 0) return [];
  const start = weekNum % pool.length;
  const picked = [];
  for (let i = 0; i < Math.min(count, pool.length); i++) {
    picked.push(pool[(start + i) % pool.length]);
  }
  return picked;
}

// Shapes a raw exercise row into the plan format the frontend player reads.
// Duration-tracked exercises (plank, mountain climber, cardio) report a
// "reps" string that's actually a time — e.g. "45s" or "10 min" — so the
// player can just render `sets × reps` uniformly without a branch for type,
// while `trackingType` tells it whether to show a rep counter or a timer.
function shapeExercise(ex, volume, completedSet) {
  const isDuration = ex.trackingType === 'duration';
  const isCardio = ex.category === 'cardio';

  let displaySets = volume.sets;
  let displayReps = volume.reps;

  if (isCardio) {
    // Cardio is one continuous block, not multi-set — sets is always 1,
    // reps shows total minutes instead of a rep range.
    displaySets = 1;
    displayReps = `${Math.round((ex.defaultDurationSec || 600) / 60)} min`;
  } else if (isDuration) {
    displayReps = `${ex.defaultDurationSec || 45}s`;
  }

  return {
    slug: ex.slug,
    name: ex.name,
    category: ex.category,
    equipment: ex.equipment,
    trackingType: ex.trackingType,
    formCue: ex.formCue || null,
    sets: displaySets,
    reps: displayReps,
    restRequired: !!ex.restRequired,
    restSeconds: ex.restSeconds || 0,
    videoPath: `/videos/exercises/${ex.slug}.mp4`,
    posterPath: `/images/exercises/${ex.slug}.jpg`,
    completed: completedSet.has(ex.slug),
  };
}

// exercises: flat array of exercise rows from Exercise.getAll()
// completedSlugs: array of slugs already logged done today
function generateTodayWorkout(user, exercises, completedSlugs = [], date = new Date()) {
  const splitDay = SPLIT_BY_LEVEL[user.activityLevel]?.[date.getDay()] || 'rest';
  const dayLabel = DAY_LABELS[splitDay];
  const volume = GOAL_VOLUME[user.goal] || GOAL_VOLUME.maintain;
  const completedSet = new Set(completedSlugs);

  if (splitDay === 'rest') {
    return { splitDay, dayLabel, sets: volume.sets, reps: volume.reps, exercises: [], estMinutes: 0, progress: { completed: 0, total: 0 } };
  }

  const exercisesByCategory = {};
  exercises.forEach((ex) => {
    if (!exercisesByCategory[ex.category]) exercisesByCategory[ex.category] = [];
    exercisesByCategory[ex.category].push(ex);
  });

  const weekNum = isoWeekNumber(date);
  const recipe = DAY_RECIPE[splitDay] || [];
  const picked = recipe.flatMap(([category, count]) => pickFromCategory(exercisesByCategory, category, count, weekNum));

  // Fat-loss plans close with one cardio block, rotated weekly same as
  // everything else. Appended last so it always lands at the end of the
  // session, after strength work.
  if (user.goal === 'lose_fat') {
    const cardioPick = pickFromCategory(exercisesByCategory, 'cardio', 1, weekNum);
    picked.push(...cardioPick);
  }

  const planExercises = picked.map((ex) => shapeExercise(ex, volume, completedSet));
  const completedCount = planExercises.filter((e) => e.completed).length;

  return {
    splitDay,
    dayLabel,
    sets: volume.sets,
    reps: volume.reps,
    exercises: planExercises,
    estMinutes: estimateMinutes(planExercises),
    progress: { completed: completedCount, total: planExercises.length },
  };
}

// Same deterministic generator, run once per day across a 7-day window
// starting Monday — this is the Schedule page's data source. Nothing new
// is invented here: it's the exact same generateTodayWorkout the Train
// page has always used, just called 7 times with 7 different dates instead
// of once with `new Date()`. That's what keeps the two pages guaranteed to
// agree — Schedule can never show a different Wednesday plan than Train
// actually loads when the user gets there.
function generateWeekPlan(user, exercises, completedByDate, weekStart) {
  const start = new Date(weekStart);
  const todayKey = dateStr(new Date());

  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = dateStr(date);
    const completedSlugs = completedByDate[key] || [];
    const plan = generateTodayWorkout(user, exercises, completedSlugs, date);

    return {
      date: key,
      weekday: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][date.getDay()],
      isToday: key === todayKey,
      isPast: key < todayKey,
      isRestDay: plan.splitDay === 'rest',
      ...plan,
    };
  });
}

module.exports = { generateTodayWorkout, generateWeekPlan, mondayOf, estimateMinutes, SPLIT_BY_LEVEL, DAY_LABELS, GOAL_VOLUME };


