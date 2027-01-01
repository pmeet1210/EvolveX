// backend/src/accounts/routes/auth.js
// Authentication and account routes

const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const authController = require('../controllers/authController');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../../src/media/profiles/'));
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    cb(null, `user_${timestamp}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    // Only allow images
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// ---- PUBLIC ROUTES ----

/**
 * POST /api/accounts/join
 * Create a new user account with full profile data
 *
 * Body:
 * {
 *   firstName: string (required)
 *   lastName: string (required)
 *   email: string (optional for MVP)
 *   age: number (required, 13-120)
 *   gender: string (required, 'male'|'female'|'other')
 *   height: number (required, 100-250 cm)
 *   weight: number (required, 30-300 kg)
 *   goal: string (required, 'lose_fat'|'build_muscle'|'maintain')
 *   activityLevel: string (required, 'beginner'|'intermediate'|'advanced')
 * }
 *
 * Files:
 * - profilePicture: optional profile picture
 */
router.post('/join', upload.single('profilePicture'), authController.join);

/**
 * POST /api/accounts/login
 * Log in an existing user
 * Body: { username, password }
 */
router.post('/login', authController.login);

/**
 * GET /api/accounts/user
 * Get current user profile
 * Requires: Auth token
 */
router.get('/user', (req, res, next) => {
  // Simple auth middleware - in production use proper JWT
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    req.userId = decoded.id;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
}, authController.getCurrentUser);

/**
 * PUT /api/accounts/profile
 * Update user profile
 * Requires: Auth token
 */
router.put('/profile', (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    req.userId = decoded.id;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
}, authController.updateProfile);

/**
 * POST /api/accounts/profile/photo
 * Upload or replace current user's profile picture
 */
router.post(
  '/profile/photo',
  (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided',
      });
    }

    try {
      const decoded = JSON.parse(
        Buffer.from(token, 'base64').toString()
      );

      req.userId = decoded.id;
      next();
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid token',
      });
    }
  },
  upload.single('profilePicture'),
  authController.updateProfilePicture
);

/**
 * DELETE /api/accounts/profile/photo
 * Remove current user's profile picture
 */
router.delete(
  '/profile/photo',
  (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No token provided',
      });
    }

    try {
      const decoded = JSON.parse(
        Buffer.from(token, 'base64').toString()
      );

      req.userId = decoded.id;
      next();
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid token',
      });
    }
  },
  authController.removeProfilePicture
);

/**
 * DELETE /api/accounts/account
 * Delete user account
 * Requires: Auth token
 */
router.delete('/account', (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    req.userId = decoded.id;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
}, authController.deleteAccount);

// Error handling middleware
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum 5MB allowed.',
      });
    }
  }
  if (err.message === 'Only image files are allowed') {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  console.error(err);
  res.status(500).json({
    success: false,
    message: 'File upload error',
    error: err.message,
  });
});

module.exports = router;