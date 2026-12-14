// Shared CORS policy for every serverless API route.
//
// A wildcard origin is deliberately not used: browsers only receive an
// `Access-Control-Allow-Origin` header when the request origin is explicitly
// trusted. The production frontend is always allowed, `ALLOWED_ORIGIN` can add
// extra origins (comma-separated), and local dev origins are allowed only
// outside production.
const PRODUCTION_ORIGIN =
  'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app';

const LOCAL_ORIGINS = ['http://localhost:8080', 'http://localhost:5173'];

const DEFAULT_METHODS = 'GET,OPTIONS,PATCH,DELETE,POST,PUT';
const DEFAULT_HEADERS =
  'X-CSRF-Token, X-Requested-With, Accept, Content-Type, Authorization';

function getAllowedOrigins(env = process.env) {
  const origins = new Set([PRODUCTION_ORIGIN]);

  for (const value of String(env.ALLOWED_ORIGIN || '').split(',')) {
    const origin = value.trim();
    if (origin) origins.add(origin);
  }

  if (env.NODE_ENV !== 'production') {
    for (const origin of LOCAL_ORIGINS) origins.add(origin);
  }

  return [...origins];
}

function resolveOrigin(req, env = process.env) {
  const requestOrigin = req && req.headers && req.headers.origin;
  if (!requestOrigin) return null;
  return getAllowedOrigins(env).includes(requestOrigin) ? requestOrigin : null;
}

function applyCors(req, res, options = {}) {
  const origin = resolveOrigin(req);
  const methods = options.methods || DEFAULT_METHODS;
  const headers = options.headers || DEFAULT_HEADERS;

  // Responses vary by request Origin, so shared caches must key on it.
  res.setHeader('Vary', 'Origin');

  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }

  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', headers);

  return origin;
}

function allowCors(fn) {
  return async (req, res) => {
    applyCors(req, res);

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    return await fn(req, res);
  };
}

module.exports = allowCors;
module.exports.applyCors = applyCors;
module.exports.getAllowedOrigins = getAllowedOrigins;
module.exports.resolveOrigin = resolveOrigin;
module.exports.PRODUCTION_ORIGIN = PRODUCTION_ORIGIN;
module.exports.LOCAL_ORIGINS = LOCAL_ORIGINS;
