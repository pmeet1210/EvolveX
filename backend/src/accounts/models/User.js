// backend/src/accounts/models/User.js
// User model and database schema

const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Path to SQLite database
const DB_PATH = path.join(__dirname, '../../../database/db.sqlite3');

let db;

// Initialize database connection — resolves only AFTER the table actually
// exists, so server.js never starts accepting requests against a half-built schema
function initializeDB() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) return reject(err);
      console.log('Connected to SQLite database');
      createUserTable((tableErr) => {
        if (tableErr) reject(tableErr);
        else resolve(db);
      });
    });
  });
}

// Create users table
function createUserTable(callback) {
  db.serialize(() => {
    const sql = `
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        passwordHash TEXT NOT NULL,
        firstName TEXT NOT NULL,
        lastName TEXT NOT NULL,
        email TEXT UNIQUE,
        age INTEGER NOT NULL,
        gender TEXT NOT NULL,
        height REAL NOT NULL,
        weight REAL NOT NULL,
        goal TEXT NOT NULL,
        activityLevel TEXT NOT NULL,
        profilePicture TEXT,
        bmi REAL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `;

    db.run(sql, (err) => {
      if (err) {
        console.error('Error creating users table:', err);
        if (callback) callback(err);
        return;
      }
      console.log('Users table ready');

      db.run(`CREATE INDEX IF NOT EXISTS idx_email ON users(email);`, (idxErr) => {
        if (idxErr) console.error('Error creating idx_email:', idxErr);
      });
      db.run(`CREATE INDEX IF NOT EXISTS idx_username ON users(username);`, (idxErr) => {
        if (idxErr) console.error('Error creating idx_username:', idxErr);
      });
      db.run(`CREATE INDEX IF NOT EXISTS idx_goal ON users(goal);`, (idxErr) => {
        if (idxErr) console.error('Error creating idx_goal:', idxErr);
        if (callback) callback(null);
      });
    });
  });
}

// User methods
const User = {
  // Create a new user
  create: (userData) => {
    return new Promise((resolve, reject) => {
      const {
        username,
        passwordHash,
        firstName,
        lastName,
        email,
        age,
        gender,
        height,
        weight,
        goal,
        activityLevel,
        profilePicture,
      } = userData;

      // Calculate BMI
      const bmi = parseFloat(((weight / ((height / 100) ** 2)).toFixed(1)));

      const sql = `
        INSERT INTO users (
          username, passwordHash, firstName, lastName, email, age, gender, 
          height, weight, goal, activityLevel, 
          profilePicture, bmi
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      db.run(
        sql,
        [
          username,
          passwordHash,
          firstName,
          lastName,
          email,
          age,
          gender,
          height,
          weight,
          goal,
          activityLevel,
          profilePicture || null,
          bmi,
        ],
        function (err) {
          if (err) {
            if (err.message.includes('users.username')) {
              reject(new Error('Username already taken'));
            } else if (err.message.includes('users.email')) {
              reject(new Error('Email already registered'));
            } else if (err.message.includes('UNIQUE constraint failed')) {
              reject(new Error('Username or email already in use'));
            } else {
              reject(err);
            }
          } else {
            resolve({ id: this.lastID, ...userData, bmi });
          }
        }
      );
    });
  },

  // Get user by username (for login)
  getByUsername: (username) => {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM users WHERE username = ?';
      db.get(sql, [username], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  // Get user by ID
  getById: (id) => {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM users WHERE id = ?';
      db.get(sql, [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  // Get user by email
  getByEmail: (email) => {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM users WHERE email = ?';
      db.get(sql, [email], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  // Get all users (for admin)
  getAll: (options = {}) => {
    return new Promise((resolve, reject) => {
      let sql = 'SELECT * FROM users';
      const params = [];

      // Filtering
      if (options.goal) {
        sql += ' WHERE goal = ?';
        params.push(options.goal);
      }

      if (options.activityLevel) {
        sql += params.length ? ' AND' : ' WHERE';
        sql += ' activityLevel = ?';
        params.push(options.activityLevel);
      }

      // Sorting
      if (options.sortBy) {
        const allowedSorts = ['createdAt', 'firstName', 'age', 'goal'];
        if (allowedSorts.includes(options.sortBy)) {
          sql += ` ORDER BY ${options.sortBy}`;
          if (options.sortOrder === 'DESC') sql += ' DESC';
        }
      }

      // Pagination
      if (options.limit) {
        sql += ` LIMIT ${options.limit}`;
        if (options.offset) {
          sql += ` OFFSET ${options.offset}`;
        }
      }

      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });
  },

  // Update user
  update: (id, userData) => {
    return new Promise((resolve, reject) => {
      const updates = [];
      const values = [];

      Object.keys(userData).forEach((key) => {
        if (key !== 'id' && key !== 'createdAt') {
          updates.push(`${key} = ?`);
          // Recalculate BMI if height or weight changed
          if (key === 'weight' || key === 'height') {
            if (userData.height && userData.weight) {
              const bmi = parseFloat(
                ((userData.weight / ((userData.height / 100) ** 2)).toFixed(1))
              );
              if (key === 'weight' || key === 'height') {
                // Will be handled in the next iteration or separately
              }
            }
          }
          values.push(userData[key]);
        }
      });

      // Recalculate BMI if needed
      if (userData.weight || userData.height) {
        const currentData = User.getById(id);
        currentData.then((current) => {
          const height = userData.height || current.height;
          const weight = userData.weight || current.weight;
          const bmi = parseFloat(((weight / ((height / 100) ** 2)).toFixed(1)));
          updates.push('bmi = ?');
          values.push(bmi);

          updates.push('updatedAt = CURRENT_TIMESTAMP');
          values.push(id);

          const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
          db.run(sql, values, function (err) {
            if (err) reject(err);
            else resolve({ id, ...userData });
          });
        });
      } else {
        updates.push('updatedAt = CURRENT_TIMESTAMP');
        values.push(id);

        const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
        db.run(sql, values, function (err) {
          if (err) reject(err);
          else resolve({ id, ...userData });
        });
      }
    });
  },

  // Delete user
  delete: (id) => {
    return new Promise((resolve, reject) => {
      const sql = 'DELETE FROM users WHERE id = ?';
      db.run(sql, [id], function (err) {
        if (err) reject(err);
        else resolve({ deletedId: id });
      });
    });
  },

  // Get user count
  count: () => {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT COUNT(*) as count FROM users';
      db.get(sql, (err, row) => {
        if (err) reject(err);
        else resolve(row.count);
      });
    });
  },

  // Get statistics
  getStats: () => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          COUNT(*) as totalUsers,
          AVG(age) as avgAge,
          AVG(weight) as avgWeight,
          AVG(height) as avgHeight,
          AVG(bmi) as avgBmi
        FROM users
      `;
      db.get(sql, (err, row) => {
        if (err) reject(err);
        else {
          resolve({
            totalUsers: row.totalUsers,
            avgAge: row.avgAge ? parseFloat(row.avgAge.toFixed(1)) : 0,
            avgWeight: row.avgWeight ? parseFloat(row.avgWeight.toFixed(1)) : 0,
            avgHeight: row.avgHeight ? parseFloat(row.avgHeight.toFixed(1)) : 0,
            avgBmi: row.avgBmi ? parseFloat(row.avgBmi.toFixed(1)) : 0,
          });
        }
      });
    });
  },

  // Get users by goal distribution
  getGoalDistribution: () => {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT goal, COUNT(*) as count
        FROM users
        GROUP BY goal
      `;
      db.all(sql, (err, rows) => {
        if (err) reject(err);
        else {
          const distribution = {};
          rows.forEach((row) => {
            distribution[row.goal] = row.count;
          });
          resolve(distribution);
        }
      });
    });
  },
};

module.exports = {
  User,
  initializeDB,
};