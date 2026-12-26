/**
 * Protected Admin API: GET / PATCH / DELETE /api/admin/orders
 * Lists live orders from the Menu page, updates status (new/preparing/ready/completed/cancelled), or deletes.
 */
const { getOrdersList, saveOrdersList, getStorageStatus } = require('../_lib/storage');
const { requireAdmin, sendJson, readJsonBody, checkSameOrigin } = require('../_lib/auth');
const { cleanText } = require('../_lib/validate');

const ALLOWED_STATUSES = ['new', 'preparing', 'ready', 'completed', 'cancelled'];

module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  if (req.method === 'GET') {
    try {
      const result = await getOrdersList();
      return sendJson(res, 200, {
        ok: true,
        configured: result.configured,
        storage: getStorageStatus(),
        items: result.items
      });
    } catch (err) {
      console.error('[api/admin/orders GET] error:', err.message);
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (!checkSameOrigin(req)) {
    return sendJson(res, 403, { ok: false, error: 'Invalid origin' });
  }

  if (req.method === 'PATCH') {
    try {
      const body = await readJsonBody(req, 32 * 1024);
      const id = cleanText(body.id, 80);
      if (!id) {
        return sendJson(res, 400, { ok: false, error: 'Order id is required.' });
      }
      const existing = await getOrdersList();
      if (!existing.configured) {
        return sendJson(res, 503, { ok: false, error: 'Upstash Redis is required for live orders.' });
      }

      let found = null;
      const next = existing.items.map((item) => {
        if (item.id !== id) return item;
        const status = ALLOWED_STATUSES.includes(body.status) ? body.status : item.status;
        found = { ...item, status, updatedAt: new Date().toISOString() };
        return found;
      });

      if (!found) {
        return sendJson(res, 404, { ok: false, error: 'Order not found.' });
      }

      await saveOrdersList(next);
      return sendJson(res, 200, { ok: true, item: found });
    } catch (err) {
      console.error('[api/admin/orders PATCH] error:', err.message);
      return sendJson(res, err.statusCode || 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'DELETE') {
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const id = cleanText(body.id || (req.query && req.query.id), 80);
      if (!id) {
        return sendJson(res, 400, { ok: false, error: 'Order id is required.' });
      }
      const existing = await getOrdersList();
      if (!existing.configured) {
        return sendJson(res, 503, { ok: false, error: 'Upstash Redis is required for live orders.' });
      }
      const next = existing.items.filter((item) => item.id !== id);
      await saveOrdersList(next);
      return sendJson(res, 200, { ok: true, deletedId: id, remaining: next.length });
    } catch (err) {
      console.error('[api/admin/orders DELETE] error:', err.message);
      return sendJson(res, err.statusCode || 500, { ok: false, error: err.message });
    }
  }

  return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
};
