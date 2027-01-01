// backend/src/server.js
// Entry point — wires DB init, static media serving, and all route groups.

const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { initializeDB } = require('./accounts/models/User');
const { initializeProgressTables } = require('./dashboard/models/Progress');
const { initializeExerciseTables } = require('./workouts/models/Exercise');
const { initializeWorkoutTables } = require('./workouts/models/Workout');
const authRoutes = require('./accounts/routes/auth');
const adminRoutes = require('./admin/routes/admin');
const dashboardRoutes = require('./dashboard/routes/dashboard');
const workoutRoutes = require('./workouts/routes/workouts');

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  'http://localhost:3000',
  process.env.CORS_ORIGIN,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (curl, Postman) and any allowed origin,
    // plus any device on your local network (192.168.x.x / 10.x.x.x) for
    // testing from your phone during development.
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      /^http:\/\/192\.168\.\d+\.\d+:3000$/.test(origin) ||
      /^http:\/\/10\.\d+\.\d+\.\d+:3000$/.test(origin)
    ) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// User-uploaded profile pictures — served at http://localhost:5000/media/profiles/...
app.use('/media', express.static(path.join(__dirname, 'media')));

initializeDB()
  .then(() => initializeProgressTables())
  .then(() => initializeExerciseTables())
  .then(() => initializeWorkoutTables())
  .then(() => console.log('Database initialized'))
  .catch((err) => {
    console.error('Database initialization error:', err);
    process.exit(1);
  });

app.use('/api/accounts', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/workouts', workoutRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

