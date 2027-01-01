// backend/src/middleware/auth.js
// Shared token check — same base64 decode logic that was previously copy-pasted
// three times inside accounts/routes/auth.js. Dashboard routes reuse this too.

function requireAuth(req, res, next) {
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
}

module.exports = { requireAuth };
