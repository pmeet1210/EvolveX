// backend/src/dashboard/models/Progress.js
// daily_metrics + challenges tables. Same sqlite3 callback-wrapped-in-Promise
// pattern as accounts/models/User.js — reuses the same db.sqlite3 connection.

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '../../../database/db.sqlite3');
let db;

function initializeProgressTables() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) return reject(err);
      db.serialize(() => {
        db.run(
          `CREATE TABLE IF NOT EXISTS daily_metrics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            userId INTEGER NOT NULL,
            date TEXT NOT NULL,
            steps INTEGER DEFAULT 0,
            distanceKm REAL DEFAULT 0,
            waterMl INTEGER DEFAULT 0,
            caloriesBurned REAL DEFAULT 0,
            proteinG REAL DEFAULT 0,
            carbsG REAL DEFAULT 0,
            weightKg REAL,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(userId, date)
          );`,
          (err1) => {
            if (err1) return reject(err1);
            db.run(`CREATE INDEX IF NOT EXISTS idx_metrics_user_date ON daily_metrics(userId, date);`);

            db.run(
              `CREATE TABLE IF NOT EXISTS challenges (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userId INTEGER NOT NULL,
                title TEXT NOT NULL,
                targetValue REAL NOT NULL,
                currentValue REAL DEFAULT 0,
                unit TEXT NOT NULL,
                status TEXT DEFAULT 'ongoing',
                weekStart TEXT NOT NULL,
                createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
              );`,
              (err2) => {
                if (err2) return reject(err2);
                db.run(`CREATE INDEX IF NOT EXISTS idx_challenges_user ON challenges(userId, weekStart);`, (err3) => {
                  if (err3) return reject(err3);
                  console.log('Progress tables ready');
                  resolve(db);
                });
              }
            );
          }
        );
      });
    });
  });
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function mondayOfWeek(d = new Date()) {
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().slice(0, 10);
}

const Progress = {
  getRange: (userId, days = 7) => {
    return new Promise((resolve, reject) => {
      const sql = `SELECT * FROM daily_metrics WHERE userId = ? ORDER BY date DESC LIMIT ?`;
      db.all(sql, [userId, days], (err, rows) => {
        if (err) reject(err);
        else resolve((rows || []).reverse());
      });
    });
  },

  getToday: (userId) => {
    return new Promise((resolve, reject) => {
      db.get(`SELECT * FROM daily_metrics WHERE userId = ? AND date = ?`, [userId, todayStr()], (err, row) => {
        if (err) reject(err);
        else resolve(row || null);
      });
    });
  },

  upsertToday: (userId, fields) => {
    return new Promise((resolve, reject) => {
      const date = todayStr();
      const allowed = ['steps', 'waterMl', 'caloriesBurned', 'proteinG', 'carbsG', 'weightKg'];
      const cols = [];
      const vals = [];
      Object.keys(fields).forEach((k) => {
        if (allowed.includes(k)) {
          cols.push(k);
          vals.push(fields[k]);
        }
      });
      if (cols.length === 0) return resolve(null);

      const setClause = cols.map((c) => `${c} = excluded.${c}`).join(', ');
      const insertCols = ['userId', 'date', ...cols].join(', ');
      const placeholders = ['?', '?', ...cols.map(() => '?')].join(', ');

      const sql = `
        INSERT INTO daily_metrics (${insertCols}) VALUES (${placeholders})
        ON CONFLICT(userId, date) DO UPDATE SET ${setClause}
      `;
      db.run(sql, [userId, date, ...vals], function (err) {
        if (err) reject(err);
        else resolve({ userId, date, ...fields });
      });
    });
  },

  getChallenges: (userId) => {
    return new Promise((resolve, reject) => {
      const weekStart = mondayOfWeek(new Date());
      db.all(
        `SELECT * FROM challenges WHERE userId = ? AND weekStart = ? ORDER BY id ASC`,
        [userId, weekStart],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows || []);
        }
      );
    });
  },

  seedWeeklyChallenges: (userId, defs) => {
    return new Promise((resolve, reject) => {
      const weekStart = mondayOfWeek(new Date());
      db.get(
        `SELECT COUNT(*) as c FROM challenges WHERE userId = ? AND weekStart = ?`,
        [userId, weekStart],
        (err, row) => {
          if (err) return reject(err);
          if (row.c > 0) return resolve(false);
          const stmt = db.prepare(
            `INSERT INTO challenges (userId, title, targetValue, currentValue, unit, status, weekStart) VALUES (?, ?, ?, 0, ?, 'ongoing', ?)`
          );
          defs.forEach((d) => stmt.run([userId, d.title, d.targetValue, d.unit, weekStart]));
          stmt.finalize((finalErr) => {
            if (finalErr) reject(finalErr);
            else resolve(true);
          });
        }
      );
    });
  },

  updateChallenge: (userId, id, currentValue) => {
    return new Promise((resolve, reject) => {
      db.get(`SELECT * FROM challenges WHERE id = ? AND userId = ?`, [id, userId], (err, row) => {
        if (err) return reject(err);
        if (!row) return reject(new Error('Challenge not found'));
        const status = currentValue >= row.targetValue ? 'complete' : 'ongoing';
        db.run(
          `UPDATE challenges SET currentValue = ?, status = ? WHERE id = ?`,
          [currentValue, status, id],
          function (updateErr) {
            if (updateErr) reject(updateErr);
            else resolve({ id, currentValue, status });
          }
        );
      });
    });
  },
};

module.exports = { Progress, initializeProgressTables, todayStr, mondayOfWeek };
