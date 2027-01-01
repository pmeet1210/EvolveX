// backend/src/workouts/models/Exercise.js
// Static exercise library (34 strength + 3 cardio, reused across every
// day/week by design — see EXERCISE_SEED below). Same sqlite3-callback-
// wrapped-in-Promise pattern as dashboard/models/Progress.js.

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '../../../database/db.sqlite3');
let db;

// trackingType: 'reps' (discrete countable motion) or 'duration' (hold /
// continuous — plank, mountain climber, all cardio).
// restRequired: whether the rest-timer interstitial fires after this one —
// true only for compound lifts and machine exercises where recovery
// actually matters; false for light isolation/core work so those flow
// straight into the next exercise without interrupting momentum.
// restSeconds: only meaningful when restRequired is true.
// formCue: one-sentence form reminder shown behind the player's "Info"
// button — drafted here, meant to be reviewed/edited by a human before
// this ships to real users, not authoritative coaching advice.
// slug is the filename stem for video/poster assets: expects
//   frontend/public/videos/exercises/<slug>.mp4
//   frontend/public/images/exercises/<slug>.jpg
const EXERCISE_SEED = [
  // chest
  { slug: 'push-up', name: 'Push-Up', category: 'chest', equipment: 'Bodyweight', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Keep your core tight and lower until your chest nearly touches the floor, elbows at about 45°.' },
  { slug: 'bench-press', name: 'Bench Press', category: 'chest', equipment: 'Barbell', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Keep your feet planted, shoulder blades pinched, and lower the bar to mid-chest with control.' },
  { slug: 'incline-dumbbell-press', name: 'Incline Dumbbell Press', category: 'chest', equipment: 'Dumbbell', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Set the bench to 30–45°, press the dumbbells up and slightly inward without locking out hard.' },
  { slug: 'chest-fly', name: 'Chest Fly', category: 'chest', equipment: 'Dumbbell', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: "Keep a slight bend in your elbows and control the stretch — don't let the weights drop past shoulder level." },
  { slug: 'decline-push-up', name: 'Decline Push-Up', category: 'chest', equipment: 'Bodyweight', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Feet elevated, hands under shoulders, lower until your upper arms are parallel to the floor.' },
  // back
  { slug: 'pull-up', name: 'Pull-Up', category: 'back', equipment: 'Bodyweight', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Start from a dead hang, pull your chest toward the bar, and control the descent instead of dropping.' },
  { slug: 'lat-pulldown', name: 'Lat Pulldown', category: 'back', equipment: 'Cable', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Pull the bar to your upper chest, driving your elbows down and back, not just bending your arms.' },
  { slug: 'bent-over-row', name: 'Bent-Over Row', category: 'back', equipment: 'Barbell', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Hinge at the hips with a flat back and row the weight toward your lower ribs.' },
  { slug: 'seated-cable-row', name: 'Seated Cable Row', category: 'back', equipment: 'Cable', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Sit tall, drive your elbows back, and avoid using momentum from your lower back.' },
  { slug: 'deadlift', name: 'Deadlift', category: 'back', equipment: 'Barbell', trackingType: 'reps', restRequired: true, restSeconds: 75,
    formCue: 'Keep the bar close to your shins, brace your core, and drive through your heels to stand tall.' },
  // shoulders
  { slug: 'overhead-press', name: 'Overhead Press', category: 'shoulders', equipment: 'Barbell', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Brace your core, press straight up, and avoid arching your lower back to finish the rep.' },
  { slug: 'lateral-raise', name: 'Lateral Raise', category: 'shoulders', equipment: 'Dumbbell', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Lead with your elbows, raise to about shoulder height, and control the lowering phase.' },
  { slug: 'front-raise', name: 'Front Raise', category: 'shoulders', equipment: 'Dumbbell', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: "Raise one or both arms to shoulder height with a slight bend in the elbow — don't swing the weight." },
  { slug: 'arnold-press', name: 'Arnold Press', category: 'shoulders', equipment: 'Dumbbell', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Rotate your palms from facing you to facing forward as you press overhead.' },
  { slug: 'rear-delt-fly', name: 'Rear Delt Fly', category: 'shoulders', equipment: 'Dumbbell', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Hinge forward slightly and squeeze your shoulder blades together as you raise your arms out.' },
  // biceps
  { slug: 'bicep-curl', name: 'Bicep Curl', category: 'biceps', equipment: 'Dumbbell', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Keep your elbows pinned to your sides and curl without swinging your torso.' },
  { slug: 'hammer-curl', name: 'Hammer Curl', category: 'biceps', equipment: 'Dumbbell', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Keep your palms facing each other throughout the curl to target the forearm and outer bicep.' },
  { slug: 'concentration-curl', name: 'Concentration Curl', category: 'biceps', equipment: 'Dumbbell', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Brace your elbow against your inner thigh and curl slowly with full control.' },
  { slug: 'cable-curl', name: 'Cable Curl', category: 'biceps', equipment: 'Cable', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: "Keep tension on the cable at the bottom of the rep instead of letting your arm fully relax." },
  // triceps
  { slug: 'tricep-dip', name: 'Tricep Dip', category: 'triceps', equipment: 'Bodyweight', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Keep your elbows tucked close and lower until your upper arms are about parallel to the floor.' },
  { slug: 'tricep-pushdown', name: 'Tricep Pushdown', category: 'triceps', equipment: 'Cable', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Keep your elbows pinned at your sides and extend fully without flaring them out.' },
  { slug: 'skull-crusher', name: 'Skull Crusher', category: 'triceps', equipment: 'Barbell', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Keep your upper arms still and lower the weight toward your forehead with control.' },
  { slug: 'overhead-tricep-extension', name: 'Overhead Tricep Extension', category: 'triceps', equipment: 'Dumbbell', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Keep your elbows pointed forward and avoid letting them flare out as you extend.' },
  // legs
  { slug: 'squat', name: 'Squat', category: 'legs', equipment: 'Barbell', trackingType: 'reps', restRequired: true, restSeconds: 75,
    formCue: 'Keep your chest up and knees tracking over your toes as you sit back into the movement.' },
  { slug: 'lunge', name: 'Lunge', category: 'legs', equipment: 'Dumbbell', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Step forward and lower until both knees are close to 90°, keeping your front knee over your ankle.' },
  { slug: 'leg-press', name: 'Leg Press', category: 'legs', equipment: 'Machine', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Keep your lower back flat against the pad and avoid locking your knees out at the top.' },
  { slug: 'leg-curl', name: 'Leg Curl', category: 'legs', equipment: 'Machine', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Squeeze your hamstrings at the top of the curl and lower with control, not momentum.' },
  { slug: 'leg-extension', name: 'Leg Extension', category: 'legs', equipment: 'Machine', trackingType: 'reps', restRequired: true, restSeconds: 60,
    formCue: 'Extend fully and pause briefly at the top before lowering slowly.' },
  { slug: 'calf-raise', name: 'Calf Raise', category: 'legs', equipment: 'Bodyweight', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Rise onto your toes as high as possible and pause before lowering through a full range of motion.' },
  // core
  { slug: 'plank', name: 'Plank', category: 'core', equipment: 'Bodyweight', trackingType: 'duration', restRequired: false, restSeconds: 0, defaultDurationSec: 45,
    formCue: 'Keep a straight line from head to heels and avoid letting your hips sag or pike up.' },
  { slug: 'crunch', name: 'Crunch', category: 'core', equipment: 'Bodyweight', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Curl your shoulders off the floor using your abs, not by pulling on your neck.' },
  { slug: 'russian-twist', name: 'Russian Twist', category: 'core', equipment: 'Bodyweight', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Keep your chest up and rotate from your core, not just swinging your arms.' },
  { slug: 'leg-raise', name: 'Leg Raise', category: 'core', equipment: 'Bodyweight', trackingType: 'reps', restRequired: false, restSeconds: 0,
    formCue: 'Keep your lower back pressed into the floor and lower your legs only as far as you can control.' },
  { slug: 'mountain-climber', name: 'Mountain Climber', category: 'core', equipment: 'Bodyweight', trackingType: 'duration', restRequired: false, restSeconds: 0, defaultDurationSec: 40,
    formCue: 'Keep your hips level and drive your knees in at a steady, controlled pace.' },
  // cardio — only surfaced for goal = lose_fat (see utils/calculations.js).
  // Kept to the 3 most common so previews are easy to source.
  { slug: 'jump-rope', name: 'Jump Rope', category: 'cardio', equipment: 'Jump Rope', trackingType: 'duration', restRequired: false, restSeconds: 0, defaultDurationSec: 600,
    formCue: 'Stay light on your feet with small hops and keep the rope turning from your wrists, not your arms.' },
  { slug: 'stationary-cycling', name: 'Stationary Cycling', category: 'cardio', equipment: 'Bike', trackingType: 'duration', restRequired: false, restSeconds: 0, defaultDurationSec: 600,
    formCue: 'Keep a steady cadence and maintain a slight bend in your knee at full extension.' },
  { slug: 'treadmill-running', name: 'Treadmill Running', category: 'cardio', equipment: 'Treadmill', trackingType: 'duration', restRequired: false, restSeconds: 0, defaultDurationSec: 600,
    formCue: 'Keep your posture tall and land lightly under your hips rather than reaching out with your stride.' },
];

function initializeExerciseTables() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) return reject(err);
      db.serialize(() => {
        db.run(
          `CREATE TABLE IF NOT EXISTS exercises (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            slug TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            equipment TEXT NOT NULL,
            trackingType TEXT NOT NULL DEFAULT 'reps',
            restRequired INTEGER NOT NULL DEFAULT 0,
            restSeconds INTEGER NOT NULL DEFAULT 0,
            defaultDurationSec INTEGER,
            formCue TEXT,
            sortOrder INTEGER NOT NULL
          );`,
          (err1) => {
            if (err1) return reject(err1);
            db.run(`CREATE INDEX IF NOT EXISTS idx_exercises_category ON exercises(category);`, (err2) => {
              if (err2) return reject(err2);
              seedExercises().then(() => {
                console.log('Exercise tables ready');
                resolve(db);
              }).catch(reject);
            });
          }
        );
      });
    });
  });
}

// Idempotent — INSERT OR IGNORE on the unique slug, safe to run every boot.
function seedExercises() {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare(
      `INSERT OR IGNORE INTO exercises
        (slug, name, category, equipment, trackingType, restRequired, restSeconds, defaultDurationSec, formCue, sortOrder)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    EXERCISE_SEED.forEach((ex, i) => {
      stmt.run([
        ex.slug,
        ex.name,
        ex.category,
        ex.equipment,
        ex.trackingType,
        ex.restRequired ? 1 : 0,
        ex.restSeconds || 0,
        ex.defaultDurationSec || null,
        ex.formCue || null,
        i,
      ]);
    });
    stmt.finalize((err) => (err ? reject(err) : resolve()));
  });
}

const Exercise = {
  getAll: () => {
    return new Promise((resolve, reject) => {
      db.all(`SELECT * FROM exercises ORDER BY sortOrder ASC`, [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
  },

  getByCategories: (categories) => {
    return new Promise((resolve, reject) => {
      const placeholders = categories.map(() => '?').join(', ');
      db.all(
        `SELECT * FROM exercises WHERE category IN (${placeholders}) ORDER BY sortOrder ASC`,
        categories,
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows || []);
        }
      );
    });
  },
};

module.exports = { Exercise, initializeExerciseTables };

