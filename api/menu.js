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
