// backend/src/workouts/models/Workout.js
// workout_logs — the ONLY thing persisted for workouts. The day's exercise
// list itself is never stored; it's regenerated deterministically each
// request by utils/calculations.js from the user's profile + today's date.
// This table just tracks which exercises (by slug) got marked done today —
// deliberately minimal, no sets/reps/weight logging, per design decision to
// keep the workout flow lightweight and friction-free.

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '../../../database/db.sqlite3');
let db;

function initializeWorkoutTables() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) return reject(err);
      db.serialize(() => {
        db.run(
          `CREATE TABLE IF NOT EXISTS workout_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER NOT NULL,
            date TEXT NOT NULL,
            exerciseSlug TEXT NOT NULL,
            completedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(userId, date, exerciseSlug)
          );`,
          (err1) => {
            if (err1) return reject(err1);
            db.run(`CREATE INDEX IF NOT EXISTS idx_workout_logs_user_date ON workout_logs(userId, date);`, (err2) => {
              if (err2) return reject(err2);
              console.log('Workout tables ready');
              resolve(db);
            });
          }
        );
      });
    });
  });
}

const Workout = {
  // Returns the set of exerciseSlugs completed today, for merging into the
  // generated plan.
  getCompletedSlugs: (userId, date) => {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT exerciseSlug FROM workout_logs WHERE userId = ? AND date = ?`,
        [userId, date],
        (err, rows) => {
          if (err) reject(err);
          else resolve((rows || []).map((r) => r.exerciseSlug));
        }
      );
    });
  },

  // Same as getCompletedSlugs, but for an inclusive date range in one query
  // instead of N — used by the week-view endpoint so rendering 7 days never
  // costs more than a single round trip to sqlite. Returns a map keyed by
  // date string so the caller can look up each day's completed set by
  // simple property access.
  getCompletedSlugsForRange: (userId, startDate, endDate) => {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT date, exerciseSlug FROM workout_logs WHERE userId = ? AND date >= ? AND date <= ?`,
        [userId, startDate, endDate],
        (err, rows) => {
          if (err) return reject(err);
          const byDate = {};
          (rows || []).forEach((r) => {
            if (!byDate[r.date]) byDate[r.date] = [];
            byDate[r.date].push(r.exerciseSlug);
          });
          resolve(byDate);
        }
      );
    });
  },

  // Toggle: if already logged for today, un-log it (lets a user undo an
  // accidental tap); otherwise mark complete. Single endpoint, no separate
  // complete/uncomplete routes to keep the API surface small.
  toggleComplete: (userId, date, exerciseSlug) => {
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT id FROM workout_logs WHERE userId = ? AND date = ? AND exerciseSlug = ?`,
        [userId, date, exerciseSlug],
        (err, row) => {
          if (err) return reject(err);
          if (row) {
            db.run(`DELETE FROM workout_logs WHERE id = ?`, [row.id], (delErr) => {
              if (delErr) reject(delErr);
              else resolve({ exerciseSlug, completed: false });
            });
          } else {
            db.run(
              `INSERT INTO workout_logs (userId, date, exerciseSlug) VALUES (?, ?, ?)`,
              [userId, date, exerciseSlug],
              (insErr) => {
                if (insErr) reject(insErr);
                else resolve({ exerciseSlug, completed: true });
              }
            );
          }
        }
      );
    });
  },
};

module.exports = { Workout, initializeWorkoutTables };


