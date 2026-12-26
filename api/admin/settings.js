/**
 * Protected Admin API: GET / PUT /api/admin/settings
 * Manages Hotel Savoy phone, WhatsApp, Maps link, address, hours, room note, and announcement banner.
 */
const { getDocument, setDocument, getStorageStatus } = require('../_lib/storage');
const { requireAdmin, sendJson, readJsonBody, checkSameOrigin } = require('../_lib/auth');
const { sanitizeSettings } = require('../_lib/validate');

module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  if (req.method === 'GET') {
    try {
      const doc = await getDocument('settings');
      return sendJson(res, 200, {
        ok: true,
        storage: getStorageStatus(),
        source: doc.source,
        hasData: Boolean(doc.data),
        settings: doc.data || sanitizeSettings({})
      });
    } catch (err) {
      console.error('[api/admin/settings GET] error:', err.message);
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'PUT') {
    if (!checkSameOrigin(req)) {
      return sendJson(res, 403, { ok: false, error: 'Invalid origin' });
    }
    try {
      const body = await readJsonBody(req, 64 * 1024);
      const settings = sanitizeSettings(body.settings || body);
      const saved = await setDocument('settings', settings);
      return sendJson(res, 200, {
        ok: true,
        source: saved.source,
        settings
      });
    } catch (err) {
      console.error('[api/admin/settings PUT] error:', err.message);
      const status = err.statusCode || 500;
      return sendJson(res, status, { ok: false, error: err.message });
    }
  }

  return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
};
