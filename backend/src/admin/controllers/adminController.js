// backend/src/admin/controllers/adminController.js
// Manage and view users

require('dotenv').config();
const { User } = require('../../accounts/models/User');

const adminController = {
  // Validates the admin key without leaking any user data.
  // Frontend calls this once, then attaches the key as "x-admin-key"
  // on every subsequent admin request.
  adminLogin: (req, res) => {
    const { key } = req.body;
    const realKey = process.env.ADMIN_SECRET;

    if (!realKey) {
      return res.status(500).json({ success: false, message: 'Admin access not configured' });
    }

    if (!key || key !== realKey) {
      return res.status(401).json({ success: false, message: 'Incorrect admin key' });
    }

    res.json({ success: true, message: 'Admin access granted' });
  },

  // Get all users
  getAllUsers: async (req, res) => {
    try {
      const {
        page = 1,
        limit = 20,
        goal,
        activityLevel,
        sortBy = 'createdAt',
        sortOrder = 'DESC',
      } = req.query;

      const offset = (page - 1) * limit;

      // Get total count
      const totalUsers = await User.count();

      // Get filtered and paginated users
      const users = await User.getAll({
        goal,
        activityLevel,
        sortBy,
        sortOrder,
        limit: parseInt(limit),
        offset: parseInt(offset),
      });

      res.json({
        success: true,
        data: users,
        pagination: {
          total: totalUsers,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(totalUsers / limit),
        },
      });
    } catch (error) {
      console.error('Get all users error:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching users',
        error: error.message,
      });
    }
  },

  // Get user by ID (admin view)
  getUserById: async (req, res) => {
    try {
      const { id } = req.params;
      const user = await User.getById(id);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching user',
        error: error.message,
      });
    }
  },

  // Update user (admin)
  updateUser: async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      // Verify user exists
      const user = await User.getById(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      const updatedUser = await User.update(id, updates);

      res.json({
        success: true,
        message: 'User updated successfully',
        data: updatedUser,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error updating user',
        error: error.message,
      });
    }
  },

  // Delete user (admin)
  deleteUser: async (req, res) => {
    try {
      const { id } = req.params;

      const user = await User.getById(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      await User.delete(id);

      res.json({
        success: true,
        message: 'User deleted successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error deleting user',
        error: error.message,
      });
    }
  },

  // Get statistics
  getStatistics: async (req, res) => {
    try {
      const stats = await User.getStats();
      const goalDistribution = await User.getGoalDistribution();
      const totalUsers = await User.count();

      res.json({
        success: true,
        data: {
          total: totalUsers,
          averageAge: stats.avgAge,
          averageWeight: stats.avgWeight,
          averageHeight: stats.avgHeight,
          averageBmi: stats.avgBmi,
          goalDistribution,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching statistics',
        error: error.message,
      });
    }
  },

  // Search users
  searchUsers: async (req, res) => {
    try {
      const { query } = req.query;

      if (!query || query.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Search query must be at least 2 characters',
        });
      }

      // Get all users and filter (in production, use database full-text search)
      const allUsers = await User.getAll();
      const results = allUsers.filter(
        (user) =>
          user.firstName.toLowerCase().includes(query.toLowerCase()) ||
          user.lastName.toLowerCase().includes(query.toLowerCase()) ||
          user.email.toLowerCase().includes(query.toLowerCase())
      );

      res.json({
        success: true,
        data: results,
        count: results.length,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error searching users',
        error: error.message,
      });
    }
  },

  // Export users to JSON
  exportUsers: async (req, res) => {
    try {
      const users = await User.getAll();

      res.setHeader('Content-Type', 'application/json');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="users-export.json"'
      );

      res.json({
        exported: new Date().toISOString(),
        count: users.length,
        users,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error exporting users',
        error: error.message,
      });
    }
  },

  // Get users by goal
  getUsersByGoal: async (req, res) => {
    try {
      const users = await User.getAll();
      const byGoal = {
        lose_fat: [],
        build_muscle: [],
        maintain: [],
      };

      users.forEach((user) => {
        if (byGoal[user.goal]) {
          byGoal[user.goal].push(user);
        }
      });

      res.json({
        success: true,
        data: byGoal,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching users by goal',
        error: error.message,
      });
    }
  },
};

module.exports = adminController;