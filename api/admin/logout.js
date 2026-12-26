/**
 * Admin Auth API: POST /api/admin/logout
 * Clears the admin session cookie.
 */
const { clearSessionCookie, sendJson } = require('../_lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }
  clearSessionCookie(req, res);
  return sendJson(res, 200, { ok: true, authenticated: false });
};
