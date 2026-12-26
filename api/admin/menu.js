/**
 * Protected Admin API: GET / PUT /api/admin/menu
 * Manages Hotel Savoy categories and menu items in Upstash Redis or Vercel Blob.
 */
const { getDocument, setDocument, getStorageStatus } = require('../_lib/storage');
const { requireAdmin, sendJson, readJsonBody, checkSameOrigin } = require('../_lib/auth');
const { sanitizeCategories, sanitizeItems } = require('../_lib/validate');

module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  if (req.method === 'GET') {
    try {
      const doc = await getDocument('menu');
      return sendJson(res, 200, {
        ok: true,
        storage: getStorageStatus(),
        source: doc.source,
        hasData: Boolean(doc.data && Array.isArray(doc.data.categories) && doc.data.categories.length),
        updatedAt: (doc.data && doc.data.updatedAt) || null,
        categories: (doc.data && Array.isArray(doc.data.categories) && doc.data.categories) || [],
        items: (doc.data && Array.isArray(doc.data.items) && doc.data.items) || []
      });
    } catch (err) {
      console.error('[api/admin/menu GET] error:', err.message);
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'PUT') {
    if (!checkSameOrigin(req)) {
      return sendJson(res, 403, { ok: false, error: 'Invalid origin' });
    }
    try {
      const body = await readJsonBody(req, 1024 * 1024);
      const categories = sanitizeCategories(body.categories);
      if (categories.length === 0) {
        return sendJson(res, 400, { ok: false, error: 'At least one valid menu category is required.' });
      }
      const validIds = new Set(categories.map((c) => c.id));
      const items = sanitizeItems(body.items, validIds);
      const payload = {
        categories,
        items,
        updatedAt: new Date().toISOString()
      };

      const saved = await setDocument('menu', payload);
      return sendJson(res, 200, {
        ok: true,
        source: saved.source,
        updatedAt: payload.updatedAt,
        categoryCount: categories.length,
        itemCount: items.length,
        categories,
        items
      });
    } catch (err) {
      console.error('[api/admin/menu PUT] error:', err.message);
      const status = err.statusCode || 500;
      return sendJson(res, status, { ok: false, error: err.message });
    }
  }

  return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
};
