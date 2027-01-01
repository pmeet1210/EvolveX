// backend/src/admin/middleware/adminAuth.js
// Protects every /api/admin/* route. Separate from regular user auth —
// admins authenticate with a secret key stored server-side, never a
// per-user account (there's no "admin flag" on the users table by design;
// this keeps it simple for a single-operator MVP).

require('dotenv').config();

function adminAuth(req, res, next) {
  const providedKey = req.headers['x-admin-key'];
  const realKey = process.env.ADMIN_SECRET;

  if (!realKey) {
    console.error('ADMIN_SECRET is not set in backend/.env — admin routes are unusable until it is.');
    return res.status(500).json({ success: false, message: 'Admin access not configured' });
  }

  if (!providedKey || providedKey !== realKey) {
    return res.status(401).json({ success: false, message: 'Invalid or missing admin key' });
  }

  next();
}

module.exports = adminAuth;