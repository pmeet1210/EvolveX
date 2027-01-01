// backend/src/admin/routes/admin.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const adminAuth = require('../middleware/adminAuth');

router.post('/login', adminController.adminLogin);

router.use(adminAuth);

router.get('/users', adminController.getAllUsers);
router.get('/users/:id', adminController.getUserById);
router.put('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);
router.get('/statistics', adminController.getStatistics);
router.get('/search', adminController.searchUsers);
router.get('/users-by-goal', adminController.getUsersByGoal);
router.get('/export', adminController.exportUsers);

module.exports = router;