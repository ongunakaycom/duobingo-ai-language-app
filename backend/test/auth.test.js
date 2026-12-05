const test = require('node:test');
const assert = require('node:assert/strict');

const { requireAuth, optionalAuth } = require('../middleware/requireAuth');

function mockResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('requireAuth rejects requests without a bearer token', () => {
  const res = mockResponse();
  const decoded = requireAuth({ headers: {} }, res);

  assert.equal(decoded, null);
  assert.equal(res.statusCode, 403);
  assert.match(res.body.message, /No token/);
});

test('requireAuth rejects malformed tokens', () => {
  const res = mockResponse();
  const decoded = requireAuth(
    { headers: { authorization: 'Bearer not-a-real-token' } },
    res
  );

  assert.equal(decoded, null);
  assert.equal(res.statusCode, 401);
  assert.match(res.body.message, /Invalid token/);
});

test('optionalAuth returns null when no token is present', () => {
  assert.equal(optionalAuth({ headers: {} }), null);
});

test('optionalAuth swallows invalid tokens instead of throwing', () => {
  assert.equal(
    optionalAuth({ headers: { authorization: 'Bearer invalid' } }),
    null
  );
});
