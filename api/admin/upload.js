/**
 * Protected Admin API: POST /api/admin/upload
 * Uploads a dish photo directly to Vercel Blob (requires BLOB_READ_WRITE_TOKEN).
 * Accepts raw binary body with Content-Type: image/jpeg | image/png | image/webp | image/avif
 * and optional header: x-file-name
 */
const { blobPut, getStorageStatus } = require('../_lib/storage');
const { requireAdmin, sendJson, readRawBody, checkSameOrigin } = require('../_lib/auth');

const ALLOWED_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif'
};

module.exports = async (req, res) => {
  if (!requireAdmin(req, res)) return;

  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }

  if (!checkSameOrigin(req)) {
    return sendJson(res, 403, { ok: false, error: 'Invalid origin' });
  }

  if (!getStorageStatus().uploadConfigured) {
    return sendJson(res, 503, {
      ok: false,
      error: 'Vercel Blob is not configured. Add a Blob Store in Vercel Dashboard (sets BLOB_READ_WRITE_TOKEN) to upload photos, or paste an image URL.'
    });
  }

  try {
    const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const ext = ALLOWED_TYPES[contentType];
    if (!ext) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Only JPG, PNG, WebP, or AVIF images are allowed.'
      });
    }

    const buffer = await readRawBody(req, 4 * 1024 * 1024);
    if (!buffer || buffer.length === 0) {
      return sendJson(res, 400, { ok: false, error: 'Empty image file.' });
    }

    const rawName = String(req.headers['x-file-name'] || 'dish-photo')
      .toLowerCase()
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'dish-photo';

    const pathname = `savoy-dishes/${rawName}-${Date.now()}.${ext}`;
    const result = await blobPut(pathname, buffer, contentType, {
      randomSuffix: true,
      allowOverwrite: false,
      cacheMaxAge: 60 * 60 * 24 * 30
    });

    return sendJson(res, 201, {
      ok: true,
      url: result.url,
      pathname: result.pathname
    });
  } catch (err) {
    console.error('[api/admin/upload] error:', err.message);
    return sendJson(res, 500, { ok: false, error: err.message });
  }
};
