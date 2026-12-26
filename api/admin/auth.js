/**
 * Combined Admin Auth API: /api/admin/auth
 * Routed via vercel.json rewrites:
 *   POST /api/admin/login   -> ?action=login
 *   POST /api/admin/logout  -> ?action=logout
 *   GET  /api/admin/session -> ?action=session
 * (Consolidated to keep total Vercel Functions within Hobby plan's 12-function limit.)
 */
const {
  getAdminPassword,
  verifyPassword,
  createSessionToken,
  isAuthenticated,
  setSessionCookie,
  clearSessionCookie,
  sendJson,
  readJsonBody,
  checkSameOrigin
} = require('../_lib/auth');
const { getStorageStatus } = require('../_lib/storage');

function getAction(req) {
  if (req.query && req.query.action) return String(req.query.action).toLowerCase();
  try {
    const u = new URL(req.url || '/', 'http://localhost');
    const q = u.searchParams.get('action');
    if (q) return q.toLowerCase();
    if (u.pathname.endsWith('/login')) return 'login';
    if (u.pathname.endsWith('/logout')) return 'logout';
    if (u.pathname.endsWith('/session')) return 'session';
  } catch (e) {}
  return 'session';
}

module.exports = async (req, res) => {
  const action = getAction(req);

  if (action === 'session') {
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
  }

  if (action === 'logout') {
    if (req.method !== 'POST') {
      return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    }
    clearSessionCookie(req, res);
    return sendJson(res, 200, { ok: true, authenticated: false });
  }

  if (action === 'login') {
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
      console.error('[api/admin/auth login] error:', err.message);
      return sendJson(res, 400, { ok: false, error: 'Invalid login request.' });
    }
  }

  return sendJson(res, 404, { ok: false, error: 'Unknown auth action' });
};
