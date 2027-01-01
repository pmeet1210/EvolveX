// backend/src/accounts/controllers/authController.js
// Handle user authentication and account creation

const { User } = require('../models/User');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

// Validation utilities
const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

const validateUsername = (username) => {
  // letters, numbers, underscores, 3-20 chars — no spaces, easy to type on login
  const re = /^[a-zA-Z0-9_]{3,20}$/;
  return re.test(username);
};

const validatePassword = (password) => {
  return typeof password === 'string' && password.length >= 6;
};

const validateAge = (age) => {
  const numAge = parseInt(age);
  return numAge >= 13 && numAge <= 120;
};

const validateHeight = (height) => {
  const numHeight = parseFloat(height);
  return numHeight >= 100 && numHeight <= 250;
};

const validateWeight = (weight) => {
  const numWeight = parseFloat(weight);
  return numWeight >= 30 && numWeight <= 300;
};

const authController = {
  // Join endpoint - Create account with all profile data
  join: async (req, res) => {
    try {
      const {
        username,
        password,
        firstName,
        lastName,
        email,
        age,
        gender,
        height,
        weight,
        goal,
        activityLevel,
      } = req.body;

      // ---- VALIDATION ----
      const errors = {};

      if (!username || !validateUsername(username)) {
        errors.username = 'Username must be 3-20 characters, letters/numbers/underscores only';
      }

      if (!password || !validatePassword(password)) {
        errors.password = 'Password must be at least 6 characters';
      }

      // Required fields
      if (!firstName || firstName.trim() === '') {
        errors.firstName = 'First name is required';
      }
      if (!lastName || lastName.trim() === '') {
        errors.lastName = 'Last name is required';
      }
      if (firstName && firstName.length > 50) {
        errors.firstName = 'First name must be less than 50 characters';
      }
      if (lastName && lastName.length > 50) {
        errors.lastName = 'Last name must be less than 50 characters';
      }

      // Email validation (optional for MVP)
      if (email) {
        if (!validateEmail(email)) {
          errors.email = 'Please provide a valid email address';
        }
      }

      // Age validation
      if (!age) {
        errors.age = 'Age is required';
      } else if (!validateAge(age)) {
        errors.age = 'Age must be between 13 and 120';
      }

      // Gender validation
      if (!gender || !['male', 'female', 'other'].includes(gender.toLowerCase())) {
        errors.gender = 'Please select a valid gender';
      }

      // Height validation
      if (!height) {
        errors.height = 'Height is required';
      } else if (!validateHeight(height)) {
        errors.height = 'Height must be between 100 and 250 cm';
      }

      // Weight validation
      if (!weight) {
        errors.weight = 'Weight is required';
      } else if (!validateWeight(weight)) {
        errors.weight = 'Weight must be between 30 and 300 kg';
      }

      // Goal validation
      if (!goal || !['lose_fat', 'build_muscle', 'maintain'].includes(goal)) {
        errors.goal = 'Please select a valid fitness goal';
      }

      // Activity level validation
      if (
        !activityLevel ||
        !['beginner', 'intermediate', 'advanced'].includes(activityLevel)
      ) {
        errors.activityLevel = 'Please select a valid activity level';
      }

      // Return validation errors if any
      if (Object.keys(errors).length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors,
        });
      }

      // ---- PROFILE PICTURE HANDLING ----
      let profilePicturePath = null;
      if (req.file) {
        // Create profiles directory if it doesn't exist
        const profilesDir = path.join(
          __dirname,
          '../../../src/media/profiles'
        );
        if (!fs.existsSync(profilesDir)) {
          fs.mkdirSync(profilesDir, { recursive: true });
        }

        // Generate unique filename
        const timestamp = Date.now();
        const fileExt = path.extname(req.file.originalname);
        const filename = `user_${timestamp}${fileExt}`;
        const filepath = path.join(profilesDir, filename);

        // Move uploaded file
        fs.renameSync(req.file.path, filepath);
        profilePicturePath = `/media/profiles/${filename}`;
      }

      // ---- CREATE USER ----
      const passwordHash = await bcrypt.hash(password, 10);

      const userData = {
        username: username.trim(),
        passwordHash,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email ? email.trim() : `user_${Date.now()}@evolveX.local`,
        age: parseInt(age),
        gender: gender.toLowerCase(),
        height: parseFloat(height),
        weight: parseFloat(weight),
        goal,
        activityLevel,
        profilePicture: profilePicturePath,
      };

      const newUser = await User.create(userData);

      // Remove sensitive data before sending response — never send passwordHash back
      const userResponse = {
        id: newUser.id,
        username: newUser.username,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        age: newUser.age,
        gender: newUser.gender,
        height: newUser.height,
        weight: newUser.weight,
        bmi: newUser.bmi,
        goal: newUser.goal,
        activityLevel: newUser.activityLevel,
        profilePicture: newUser.profilePicture,
        createdAt: newUser.createdAt,
      };

      // Generate a simple token (in production, use proper JWT)
      const token = Buffer.from(JSON.stringify({ id: newUser.id })).toString(
        'base64'
      );

      res.status(201).json({
        success: true,
        message: 'Account created successfully!',
        user: userResponse,
        token,
      });
    } catch (error) {
      console.error('Join error:', error);

      if (error.message === 'Email already registered') {
        return res.status(400).json({
          success: false,
          message: 'Email already registered',
          errors: { email: error.message },
        });
      }

      if (error.message === 'Username already taken') {
        return res.status(400).json({
          success: false,
          message: 'Username already taken',
          errors: { username: error.message },
        });
      }

      res.status(500).json({
        success: false,
        message: 'Error creating account',
        error: error.message,
      });
    }
  },

  // Login endpoint — for returning users
  login: async (req, res) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          success: false,
          message: 'Username and password are required',
        });
      }

      const user = await User.getByUsername(username.trim());

      // Same error for "user not found" and "wrong password" — don't reveal
      // which one it was, that's a basic security practice for login endpoints
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Incorrect username or password',
        });
      }

      const passwordMatches = await bcrypt.compare(password, user.passwordHash);
      if (!passwordMatches) {
        return res.status(401).json({
          success: false,
          message: 'Incorrect username or password',
        });
      }

      const userResponse = {
        id: user.id,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        age: user.age,
        gender: user.gender,
        height: user.height,
        weight: user.weight,
        bmi: user.bmi,
        goal: user.goal,
        activityLevel: user.activityLevel,
        profilePicture: user.profilePicture,
        createdAt: user.createdAt,
      };

      const token = Buffer.from(JSON.stringify({ id: user.id })).toString('base64');

      res.json({
        success: true,
        message: 'Welcome back!',
        user: userResponse,
        token,
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Error logging in',
        error: error.message,
      });
    }
  },

  // Get current user
  getCurrentUser: async (req, res) => {
    try {
      const userId = req.userId; // Set by auth middleware
      const user = await User.getById(userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      res.json({
        success: true,
        user,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching user',
        error: error.message,
      });
    }
  },

  // Update user profile
  updateProfile: async (req, res) => {
    try {
      const userId = req.userId;
      const updates = {};

      // Only allow specific fields to be updated
      const allowedFields = [
        'firstName',
        'lastName',
        'age',
        'gender',
        'height',
        'weight',
        'goal',
        'activityLevel',
      ];

      Object.keys(req.body).forEach((key) => {
        if (allowedFields.includes(key)) {
          updates[key] = req.body[key];
        }
      });

      // Validate updates if provided
      if (updates.age && !validateAge(updates.age)) {
        return res.status(400).json({
          success: false,
          errors: { age: 'Invalid age' },
        });
      }

      if (updates.height && !validateHeight(updates.height)) {
        return res.status(400).json({
          success: false,
          errors: { height: 'Invalid height' },
        });
      }

      if (updates.weight && !validateWeight(updates.weight)) {
        return res.status(400).json({
          success: false,
          errors: { weight: 'Invalid weight' },
        });
      }

      const updatedUser = await User.update(userId, updates);

      res.json({
        success: true,
        message: 'Profile updated successfully',
        user: updatedUser,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error updating profile',
        error: error.message,
      });
    }
  },

  // Upload / replace profile picture
  updateProfilePicture: async (req, res) => {
    try {
      const userId = req.userId;

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No profile picture was uploaded',
        });
      }

      const currentUser = await User.getById(userId);

      if (!currentUser) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      const newProfilePicture = `/media/profiles/${req.file.filename}`;

      try {
        await User.update(userId, {
          profilePicture: newProfilePicture,
        });
      } catch (updateError) {
        // Database update failed, so remove the newly uploaded file
        // to prevent orphaned media files.
        try {
          if (req.file.path && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
          }
        } catch (cleanupError) {
          console.error(
            'Failed to clean up uploaded profile picture:',
            cleanupError
          );
        }

        throw updateError;
      }

      // Delete the previous profile image after the database update succeeds.
      if (currentUser.profilePicture) {
        const oldPicturePath = path.join(
          __dirname,
          '../../../src',
          currentUser.profilePicture.replace(/^\/+/, '')
        );

        if (
          fs.existsSync(oldPicturePath) &&
          oldPicturePath !== req.file.path
        ) {
          try {
            fs.unlinkSync(oldPicturePath);
          } catch (deleteError) {
            console.error(
              'Failed to delete previous profile picture:',
              deleteError
            );
          }
        }
      }

      const updatedUser = await User.getById(userId);

      return res.json({
        success: true,
        message: 'Profile picture updated successfully',
        user: updatedUser,
      });
    } catch (error) {
      console.error('Profile picture upload error:', error);

      return res.status(500).json({
        success: false,
        message: 'Error updating profile picture',
        error: error.message,
      });
    }
  },

  // Remove profile picture
  removeProfilePicture: async (req, res) => {
    try {
      const userId = req.userId;

      const currentUser = await User.getById(userId);

      if (!currentUser) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      if (currentUser.profilePicture) {
        const picturePath = path.join(
          __dirname,
          '../../../src',
          currentUser.profilePicture.replace(/^\/+/, '')
        );

        if (fs.existsSync(picturePath)) {
          try {
            fs.unlinkSync(picturePath);
          } catch (deleteError) {
            console.error(
              'Failed to delete profile picture file:',
              deleteError
            );
          }
        }
      }

      await User.update(userId, {
        profilePicture: null,
      });

      const updatedUser = await User.getById(userId);

      return res.json({
        success: true,
        message: 'Profile picture removed successfully',
        user: updatedUser,
      });
    } catch (error) {
      console.error('Profile picture removal error:', error);

      return res.status(500).json({
        success: false,
        message: 'Error removing profile picture',
        error: error.message,
      });
    }
  },

  // Delete account
  deleteAccount: async (req, res) => {
    try {
      const userId = req.userId;

      // Get user to find profile picture
      const user = await User.getById(userId);

      // Delete profile picture if exists
      if (user && user.profilePicture) {
        const picturePath = path.join(
          __dirname,
          '../../../src',
          user.profilePicture
        );
        if (fs.existsSync(picturePath)) {
          fs.unlinkSync(picturePath);
        }
      }

      // Delete user from database
      await User.delete(userId);

      res.json({
        success: true,
        message: 'Account deleted successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error deleting account',
        error: error.message,
      });
    }
  },
};

module.exports = authController;