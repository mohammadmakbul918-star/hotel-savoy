/**
 * Public API: POST /api/orders
 * Saves a customer menu order privately into Upstash Redis so it appears in /admin → Orders.
 * Returns { ok: true, saved: true, order } with an orderCode like HS-12345.
 */
const { getOrdersList, saveOrdersList } = require('./_lib/storage');
const { sendJson, readJsonBody, checkSameOrigin } = require('./_lib/auth');
const { sanitizeOrderInput } = require('./_lib/validate');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  if (!checkSameOrigin(req)) {
    return sendJson(res, 403, { ok: false, error: 'Invalid origin' });
  }

  try {
    const body = await readJsonBody(req, 32 * 1024);
    const { order, error } = sanitizeOrderInput(body);
    if (error) {
      return sendJson(res, 400, { ok: false, error });
    }

    const existing = await getOrdersList();
    if (!existing.configured) {
      return sendJson(res, 200, {
        ok: true,
        saved: false,
        reason: 'redis_not_configured',
        order
      });
    }

    const updated = [order, ...existing.items].slice(0, 500);
    await saveOrdersList(updated);

    return sendJson(res, 201, {
      ok: true,
      saved: true,
      order
    });
  } catch (err) {
    console.error('[api/orders] error:', err.message);
    return sendJson(res, 500, { ok: false, error: 'Could not place order. Please try WhatsApp.' });
  }
};
