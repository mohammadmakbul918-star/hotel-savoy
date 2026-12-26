/**
 * Hotel Savoy — Shared Auth, Cookie & Response Helpers (Zero Dependencies)
 *
 * Environment Variables:
 *   ADMIN_PASSWORD       (Required) Single admin login password
 *   ADMIN_SESSION_SECRET (Optional) Secret used to sign HMAC-SHA256 session cookies
 */
const crypto = require('crypto');

const COOKIE_NAME = 'savoy_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || '';
}

function getSessionSecret() {
  const explicit = process.env.ADMIN_SESSION_SECRET;
  if (explicit && explicit.length >= 16) {
    return explicit;
  }
  const pwd = getAdminPassword();
  if (!pwd) return '';
  return crypto.createHash('sha256').update(`hotel-savoy-session::${pwd}`).digest('hex');
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(b64, 'base64').toString('utf8');
}

function signPayload(payloadB64, secret) {
  return crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) {
    const hashA = crypto.createHash('sha256').update(bufA).digest();
    const hashB = crypto.createHash('sha256').update(bufB).digest();
    crypto.timingSafeEqual(hashA, hashB);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPassword(inputPassword) {
  const expected = getAdminPassword();
  if (!expected) return false;
  return timingSafeEqualStr(String(inputPassword || ''), expected);
}

function createSessionToken() {
  const secret = getSessionSecret();
  if (!secret) return '';
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    role: 'admin',
    iat: now,
    exp: now + SESSION_TTL_SECONDS
  };
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const sig = signPayload(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

function parseCookies(req) {
  const header = (req.headers && req.headers.cookie) || '';
  const result = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) return;
    try {
      result[key] = decodeURIComponent(val);
    } catch (e) {
      result[key] = val;
    }
  });
  return result;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return false;
  const secret = getSessionSecret();
  if (!secret) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  const expectedSig = signPayload(payloadB64, secret);
  if (!timingSafeEqualStr(sig, expectedSig)) return false;
  try {
    const payload = JSON.parse(base64UrlDecode(payloadB64));
    if (!payload || payload.role !== 'admin') return false;
    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp < now) return false;
    return true;
  } catch (e) {
    return false;
  }
}

function isAuthenticated(req) {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  return verifySessionToken(token);
}

function isSecureRequest(req) {
  const proto = (req.headers && req.headers['x-forwarded-proto']) || '';
  if (proto) return proto.split(',')[0].trim() === 'https';
  const host = (req.headers && req.headers.host) || '';
  return !/^localhost(:\d+)?$/i.test(host) && !/^127\.0\.0\.1(:\d+)?$/.test(host);
}

function setSessionCookie(req, res, token) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SECONDS}`
  ];
  if (isSecureRequest(req)) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
  const parts = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  if (isSecureRequest(req)) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function sendJson(res, status, data, cacheControl = 'no-store') {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  return res.status(status).json(data);
}

function requireAdmin(req, res) {
  if (!getAdminPassword()) {
    sendJson(res, 503, {
      ok: false,
      error: 'ADMIN_PASSWORD is not configured in Vercel Environment Variables.'
    });
    return false;
  }
  if (!isAuthenticated(req)) {
    sendJson(res, 401, {
      ok: false,
      error: 'Unauthorized. Please log in to Hotel Savoy Admin.'
    });
    return false;
  }
  return true;
}

async function readJsonBody(req, maxBytes = 1024 * 1024) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') {
    if (req.body.length > maxBytes) {
      throw new Error('Request payload too large');
    }
    return JSON.parse(req.body || '{}');
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

async function readRawBody(req, maxBytes = 4 * 1024 * 1024) {
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > maxBytes) {
      throw new Error('File too large');
    }
    return req.body;
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('File too large (max 4 MB)'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function checkSameOrigin(req) {
  const origin = req.headers && req.headers.origin;
  const host = req.headers && req.headers.host;
  if (!origin || !host) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch (e) {
    return false;
  }
}

module.exports = {
  COOKIE_NAME,
  getAdminPassword,
  verifyPassword,
  createSessionToken,
  isAuthenticated,
  setSessionCookie,
  clearSessionCookie,
  sendJson,
  requireAdmin,
  readJsonBody,
  readRawBody,
  checkSameOrigin
};
