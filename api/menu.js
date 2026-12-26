/**
 * Public API: GET /api/menu
 * Returns live Hotel Savoy menu data stored in Upstash Redis or Vercel Blob.
 * Falls back cleanly with { configured: false } so static js/menu-data.js always works.
 */
const { getDocument } = require('./_lib/storage');
const { sendJson } = require('./_lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  // Handle /api/site-data rewrite cleanly inside the same function (saves Hobby function slot)
  let reqType = (req.query && req.query.type) || '';
  if (!reqType) {
    try {
      const u = new URL(req.url || '/', 'http://localhost');
      reqType = u.searchParams.get('type') || (u.pathname.endsWith('/site-data') ? 'site' : '');
    } catch (e) {}
  }

  if (reqType === 'site') {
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
      console.error('[api/menu?type=site] error:', err.message);
      return sendJson(res, 200, { configured: false, hasData: false }, 'public, max-age=30');
    }
  }

  try {
    const [menuDoc, settingsDoc] = await Promise.all([
      getDocument('menu'),
      getDocument('settings')
    ]);

    const hasMenu = Boolean(
      menuDoc.configured &&
      menuDoc.data &&
      Array.isArray(menuDoc.data.categories) &&
      Array.isArray(menuDoc.data.items) &&
      menuDoc.data.categories.length > 0
    );

    const hasSettings = Boolean(settingsDoc.configured && settingsDoc.data);
    const cacheHeader = 'public, max-age=30, s-maxage=60, stale-while-revalidate=300';

    if (!hasMenu && !hasSettings) {
      return sendJson(res, 200, {
        configured: menuDoc.configured,
        hasData: false,
        source: menuDoc.source
      }, cacheHeader);
    }

    return sendJson(res, 200, {
      configured: true,
      hasData: hasMenu,
      source: menuDoc.source,
      updatedAt: (menuDoc.data && menuDoc.data.updatedAt) || null,
      categories: hasMenu ? menuDoc.data.categories : null,
      items: hasMenu ? menuDoc.data.items : null,
      config: hasSettings
        ? {
            phoneDisplay: settingsDoc.data.phoneDisplay,
            phoneHref: settingsDoc.data.phoneHref,
            whatsappNumber: settingsDoc.data.whatsappNumber,
            mapsUrl: settingsDoc.data.mapsUrl
          }
        : null
    }, cacheHeader);
  } catch (err) {
    console.error('[api/menu] error:', err.message);
    return sendJson(res, 200, { configured: false, hasData: false }, 'public, max-age=30');
  }
};
