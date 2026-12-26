/**
 * Admin Auth API: GET /api/admin/session
 * Returns session authentication status & Vercel storage diagnostics.
 */
const { getAdminPassword, isAuthenticated, sendJson } = require('../_lib/auth');
const { getStorageStatus } = require('../_lib/storage');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  const adminPasswordConfigured = Boolean(getAdminPassword());
  const authenticated = adminPasswordConfigured && isAuthenticated(req);

  return sendJson(res, 200, {
    ok: true,
    authenticated,
    adminPasswordConfigured,
    storage: getStorageStatus()
  });
};
