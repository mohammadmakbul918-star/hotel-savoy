/**
 * Hotel Savoy — Zero-Dependency Vercel Storage Adapter
 *
 * Supports:
 *   1. Upstash Redis REST API (recommended for menu, settings & private enquiries)
 *      Env vars: UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 *      (also accepts legacy KV_REST_API_URL + KV_REST_API_TOKEN)
 *   2. Vercel Blob REST API (for image uploads + optional menu/settings JSON storage)
 *      Env var: BLOB_READ_WRITE_TOKEN
 */

const BLOB_API_BASE = 'https://blob.vercel-storage.com';
const BLOB_API_VERSION = '7';

const KEYS = {
  menu: 'savoy:menu:v1',
  settings: 'savoy:settings:v1',
  enquiries: 'savoy:enquiries:v1',
  orders: 'savoy:orders:v1'
};

const BLOB_PATHS = {
  menu: 'savoy-data/menu.json',
  settings: 'savoy-data/settings.json'
};

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

function getBlobToken() {
  return process.env.BLOB_READ_WRITE_TOKEN || '';
}

function getStorageStatus() {
  const hasRedis = Boolean(getRedisConfig());
  const hasBlob = Boolean(getBlobToken());
  let mode = 'none';
  if (hasRedis && hasBlob) mode = 'redis+blob';
  else if (hasRedis) mode = 'redis';
  else if (hasBlob) mode = 'blob';

  return {
    configured: hasRedis || hasBlob,
    mode,
    hasRedis,
    hasBlob,
    enquiriesConfigured: hasRedis, // Keep guest phone/name enquiries strictly in private Redis
    uploadConfigured: hasBlob
  };
}

/* ---------------- Upstash Redis REST ---------------- */

async function redisCommand(commandArray) {
  const cfg = getRedisConfig();
  if (!cfg) throw new Error('Upstash Redis is not configured.');

  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(commandArray)
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Redis error (${res.status}): ${errText.slice(0, 160)}`);
  }
  const data = await res.json();
  if (data && data.error) {
    throw new Error(`Redis error: ${data.error}`);
  }
  return data ? data.result : null;
}

async function redisGetJson(key) {
  const raw = await redisCommand(['GET', key]);
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

async function redisSetJson(key, value) {
  await redisCommand(['SET', key, JSON.stringify(value)]);
  return value;
}

/* ---------------- Vercel Blob REST ---------------- */

async function blobFindUrl(pathname) {
  const token = getBlobToken();
  if (!token) return null;

  const url = `${BLOB_API_BASE}?prefix=${encodeURIComponent(pathname)}&limit=10`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'x-api-version': BLOB_API_VERSION
    }
  });

  if (!res.ok) {
    return null;
  }
  const data = await res.json();
  if (!data || !Array.isArray(data.blobs)) return null;
  const match = data.blobs.find((b) => b.pathname === pathname) || data.blobs[0];
  return match ? match.url : null;
}

async function blobGetJson(pathname) {
  const url = await blobFindUrl(pathname);
  if (!url) return null;

  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${sep}t=${Date.now()}`, {
    headers: { 'Cache-Control': 'no-cache' }
  });
  if (!res.ok) return null;
  try {
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function blobPut(pathname, bodyBuffer, contentType, options = {}) {
  const token = getBlobToken();
  if (!token) throw new Error('Vercel Blob is not configured.');

  const safePath = String(pathname)
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');

  const headers = {
    Authorization: `Bearer ${token}`,
    'x-api-version': BLOB_API_VERSION,
    'x-content-type': contentType || 'application/octet-stream',
    'x-add-random-suffix': options.randomSuffix ? '1' : '0',
    'x-allow-overwrite': options.allowOverwrite ? '1' : '0',
    'x-cache-control-max-age': String(options.cacheMaxAge || 60),
    'Content-Type': contentType || 'application/octet-stream'
  };

  const res = await fetch(`${BLOB_API_BASE}/${safePath}`, {
    method: 'PUT',
    headers,
    body: bodyBuffer
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Blob upload failed (${res.status}): ${errText.slice(0, 180)}`);
  }
  return await res.json();
}

async function blobPutJson(pathname, value) {
  const buf = Buffer.from(JSON.stringify(value, null, 2), 'utf8');
  return blobPut(pathname, buf, 'application/json; charset=utf-8', {
    randomSuffix: false,
    allowOverwrite: true,
    cacheMaxAge: 60
  });
}

/* ---------------- High-level Document API ---------------- */

async function getDocument(name) {
  const status = getStorageStatus();
  if (!status.configured) {
    return { configured: false, source: 'none', data: null };
  }
  if (status.hasRedis) {
    const data = await redisGetJson(KEYS[name]);
    return { configured: true, source: 'redis', data };
  }
  if (status.hasBlob && BLOB_PATHS[name]) {
    const data = await blobGetJson(BLOB_PATHS[name]);
    return { configured: true, source: 'blob', data };
  }
  return { configured: false, source: 'none', data: null };
}

async function setDocument(name, value) {
  const status = getStorageStatus();
  if (!status.configured) {
    const err = new Error('Storage is not connected yet. Connect Upstash Redis or Vercel Blob in Vercel Dashboard.');
    err.statusCode = 503;
    throw err;
  }
  if (status.hasRedis) {
    await redisSetJson(KEYS[name], value);
    return { source: 'redis', value };
  }
  if (status.hasBlob && BLOB_PATHS[name]) {
    await blobPutJson(BLOB_PATHS[name], value);
    return { source: 'blob', value };
  }
  const err = new Error('Upstash Redis is required to store private enquiry records.');
  err.statusCode = 503;
  throw err;
}

async function getEnquiriesList() {
  const status = getStorageStatus();
  if (!status.hasRedis) {
    return { configured: false, items: [] };
  }
  const data = await redisGetJson(KEYS.enquiries);
  return {
    configured: true,
    items: Array.isArray(data) ? data : []
  };
}

async function saveEnquiriesList(items) {
  const status = getStorageStatus();
  if (!status.hasRedis) {
    const err = new Error('Upstash Redis is required to save customer enquiries securely.');
    err.statusCode = 503;
    throw err;
  }
  const trimmed = Array.isArray(items) ? items.slice(0, 500) : [];
  await redisSetJson(KEYS.enquiries, trimmed);
  return trimmed;
}

async function getOrdersList() {
  const status = getStorageStatus();
  if (!status.hasRedis) {
    return { configured: false, items: [] };
  }
  const data = await redisGetJson(KEYS.orders);
  return {
    configured: true,
    items: Array.isArray(data) ? data : []
  };
}

async function saveOrdersList(items) {
  const status = getStorageStatus();
  if (!status.hasRedis) {
    const err = new Error('Upstash Redis is required to save customer orders securely.');
    err.statusCode = 503;
    throw err;
  }
  const trimmed = Array.isArray(items) ? items.slice(0, 500) : [];
  await redisSetJson(KEYS.orders, trimmed);
  return trimmed;
}

module.exports = {
  KEYS,
  getStorageStatus,
  getDocument,
  setDocument,
  getEnquiriesList,
  saveEnquiriesList,
  getOrdersList,
  saveOrdersList,
  blobPut
};
