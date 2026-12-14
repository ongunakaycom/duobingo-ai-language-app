const test = require('node:test');
const assert = require('node:assert/strict');

const allowCors = require('../api/_utils/cors');
const {
  PRODUCTION_ORIGIN,
  applyCors,
  getAllowedOrigins,
  resolveOrigin,
} = require('../api/_utils/cors');

function mockResponse() {
  return {
    headers: {},
    statusCode: null,
    ended: false,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
}

function withEnv(vars, fn) {
  const previous = {};
  for (const [key, value] of Object.entries(vars)) {
    previous[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return fn();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test('allowCors echoes the production origin and answers preflight with 204', async () => {
  const wrapped = allowCors(() => {
    throw new Error('handler should not run for OPTIONS');
  });
  const res = mockResponse();

  await wrapped(
    { method: 'OPTIONS', headers: { origin: PRODUCTION_ORIGIN } },
    res
  );

  assert.equal(res.statusCode, 204);
  assert.equal(res.ended, true);
  assert.equal(res.headers['access-control-allow-origin'], PRODUCTION_ORIGIN);
  assert.equal(res.headers['access-control-allow-credentials'], 'true');
  assert.equal(res.headers.vary, 'Origin');
});

test('allowCors does not echo untrusted origins', async () => {
  const wrapped = allowCors(() => {
    throw new Error('handler should not run for OPTIONS');
  });
  const res = mockResponse();

  await wrapped(
    { method: 'OPTIONS', headers: { origin: 'https://evil.example.com' } },
    res
  );

  assert.equal(res.statusCode, 204);
  assert.equal(res.headers['access-control-allow-origin'], undefined);
  assert.equal(res.headers.vary, 'Origin');
});

test('allowCors forwards normal requests to the handler', async () => {
  let called = false;
  const wrapped = allowCors(async (req, res) => {
    called = true;
    res.status(200).end();
  });
  const res = mockResponse();

  await wrapped(
    { method: 'POST', headers: { origin: PRODUCTION_ORIGIN } },
    res
  );

  assert.equal(called, true);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['access-control-allow-origin'], PRODUCTION_ORIGIN);
});

test('local development origins are allowed only outside production', () => {
  withEnv({ NODE_ENV: 'development', ALLOWED_ORIGIN: undefined }, () => {
    const origins = getAllowedOrigins();
    assert.ok(origins.includes('http://localhost:8080'));
    assert.ok(origins.includes('http://localhost:5173'));
  });

  withEnv({ NODE_ENV: 'production', ALLOWED_ORIGIN: undefined }, () => {
    const origins = getAllowedOrigins();
    assert.deepEqual(origins, [PRODUCTION_ORIGIN]);

    const res = mockResponse();
    const origin = applyCors(
      { headers: { origin: 'http://localhost:5173' } },
      res
    );
    assert.equal(origin, null);
    assert.equal(res.headers['access-control-allow-origin'], undefined);
  });
});

test('ALLOWED_ORIGIN can add extra trusted origins', () => {
  withEnv(
    { NODE_ENV: 'production', ALLOWED_ORIGIN: 'https://preview.example.com, https://admin.example.com' },
    () => {
      assert.equal(
        resolveOrigin({ headers: { origin: 'https://preview.example.com' } }),
        'https://preview.example.com'
      );
      assert.equal(
        resolveOrigin({ headers: { origin: 'https://admin.example.com' } }),
        'https://admin.example.com'
      );
      assert.equal(
        resolveOrigin({ headers: { origin: 'https://evil.example.com' } }),
        null
      );
    }
  );
});
