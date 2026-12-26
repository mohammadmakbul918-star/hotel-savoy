/**
 * Public API: POST /api/enquiries
 * Saves customer enquiries submitted via Contact page into Upstash Redis (private).
 * If Redis is not configured yet, gracefully returns { ok: true, saved: false } so WhatsApp flow continues.
 */
const { getEnquiriesList, saveEnquiriesList } = require('./_lib/storage');
const { sendJson, readJsonBody, checkSameOrigin } = require('./_lib/auth');
const { sanitizeEnquiryInput } = require('./_lib/validate');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  if (!checkSameOrigin(req)) {
    return sendJson(res, 403, { ok: false, error: 'Invalid origin' });
  }

  try {
    const body = await readJsonBody(req, 32 * 1024);
    const { enquiry, error } = sanitizeEnquiryInput(body);
    if (error) {
      return sendJson(res, 400, { ok: false, error });
    }

    const existing = await getEnquiriesList();
    if (!existing.configured) {
      return sendJson(res, 200, { ok: true, saved: false, reason: 'redis_not_configured' });
    }

    const updated = [enquiry, ...existing.items].slice(0, 500);
    await saveEnquiriesList(updated);

    return sendJson(res, 201, { ok: true, saved: true, id: enquiry.id });
  } catch (err) {
    console.error('[api/enquiries] error:', err.message);
    return sendJson(res, 500, { ok: false, error: 'Could not save enquiry.' });
  }
};
