/**
 * Protected Admin API: GET / PATCH / DELETE /api/admin/enquiries
 * Views, updates status/notes, and deletes guest enquiries stored privately in Upstash Redis.
 */
const { getEnquiriesList, saveEnquiriesList, getStorageStatus } = require('../_lib/storage');
const { requireAdmin, sendJson, readJsonBody, checkSameOrigin } = require('../_lib/auth');
const { cleanText, cleanMultiline } = require('../_lib/validate');

module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  if (req.method === 'GET') {
    try {
      const result = await getEnquiriesList();
      return sendJson(res, 200, {
        ok: true,
        configured: result.configured,
        storage: getStorageStatus(),
        items: result.items
      });
    } catch (err) {
      console.error('[api/admin/enquiries GET] error:', err.message);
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
        return sendJson(res, 400, { ok: false, error: 'Enquiry id is required.' });
      }
      const existing = await getEnquiriesList();
      if (!existing.configured) {
        return sendJson(res, 503, { ok: false, error: 'Upstash Redis is required for enquiries.' });
      }

      let found = null;
      const next = existing.items.map((item) => {
        if (item.id !== id) return item;
        const status = ['new', 'contacted', 'completed'].includes(body.status) ? body.status : item.status;
        const note = body.note !== undefined ? cleanMultiline(body.note, 500) : item.note;
        found = { ...item, status, note, updatedAt: new Date().toISOString() };
        return found;
      });

      if (!found) {
        return sendJson(res, 404, { ok: false, error: 'Enquiry not found.' });
      }

      await saveEnquiriesList(next);
      return sendJson(res, 200, { ok: true, item: found });
    } catch (err) {
      console.error('[api/admin/enquiries PATCH] error:', err.message);
      return sendJson(res, err.statusCode || 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'DELETE') {
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const id = cleanText(body.id || (req.query && req.query.id), 80);
      if (!id) {
        return sendJson(res, 400, { ok: false, error: 'Enquiry id is required.' });
      }
      const existing = await getEnquiriesList();
      if (!existing.configured) {
        return sendJson(res, 503, { ok: false, error: 'Upstash Redis is required for enquiries.' });
      }
      const next = existing.items.filter((item) => item.id !== id);
      await saveEnquiriesList(next);
      return sendJson(res, 200, { ok: true, deletedId: id, remaining: next.length });
    } catch (err) {
      console.error('[api/admin/enquiries DELETE] error:', err.message);
      return sendJson(res, err.statusCode || 500, { ok: false, error: err.message });
    }
  }

  return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
};
