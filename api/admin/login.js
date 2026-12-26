/**
 * Admin Auth API: POST /api/admin/login
 * Verifies ADMIN_PASSWORD and sets an HttpOnly HMAC-SHA256 session cookie.
 */
const {
  getAdminPassword,
  verifyPassword,
  createSessionToken,
  setSessionCookie,
  sendJson,
  readJsonBody,
  checkSameOrigin
} = require('../_lib/auth');
const { getStorageStatus } = require('../_lib/storage');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  if (!checkSameOrigin(req)) {
    return sendJson(res, 403, { ok: false, error: 'Invalid origin' });
  }

  if (!getAdminPassword()) {
    return sendJson(res, 503, {
      ok: false,
      error: 'ADMIN_PASSWORD is not set yet. Add it in Vercel Project Settings → Environment Variables and redeploy.'
    });
  }

  try {
    const body = await readJsonBody(req, 16 * 1024);
    const password = String(body.password || '');

    if (!verifyPassword(password)) {
      // Tiny delay to discourage automated brute-force guessing
      await new Promise((resolve) => setTimeout(resolve, 350));
      return sendJson(res, 401, { ok: false, error: 'Wrong admin password. Please try again.' });
    }

    const token = createSessionToken();
    setSessionCookie(req, res, token);

    return sendJson(res, 200, {
      ok: true,
      authenticated: true,
      storage: getStorageStatus()
    });
  } catch (err) {
    console.error('[api/admin/login] error:', err.message);
    return sendJson(res, 400, { ok: false, error: 'Invalid login request.' });
  }
};
