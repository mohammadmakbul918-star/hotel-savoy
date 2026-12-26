/**
 * Public API: GET /api/site-data
 * Returns dynamic hotel contact settings & top announcement banner.
 */
const { getDocument } = require('./_lib/storage');
const { sendJson } = require('./_lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  try {
    const doc = await getDocument('settings');
    const cacheHeader = 'public, max-age=30, s-maxage=60, stale-while-revalidate=300';
    if (!doc.configured || !doc.data) {
      return sendJson(res, 200, { configured: doc.configured, hasData: false }, cacheHeader);
    }
    return sendJson(res, 200, {
      configured: true,
      hasData: true,
      source: doc.source,
      settings: doc.data
    }, cacheHeader);
  } catch (err) {
    console.error('[api/site-data] error:', err.message);
    return sendJson(res, 200, { configured: false, hasData: false }, 'public, max-age=30');
  }
};
