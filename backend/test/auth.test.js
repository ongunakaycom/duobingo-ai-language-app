const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const User = require('../models/User');
const { requireAuth, optionalAuth } = require('../middleware/requireAuth');
const authMiddleware = require('../middleware/authMiddleware');

process.env.JWT_SECRET_KEY = 'test-secret-key';

const USER_ID = '507f1f77bcf86cd799439011';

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

function tokenFor(userId = USER_ID) {
  return jwt.sign({ userId, email: 'learner@example.com' }, process.env.JWT_SECRET_KEY, {
    expiresIn: '1h',
  });
}

function stubUserLookup(user) {
  const original = User.findById;
  User.findById = () => ({
    select() {
      return {
        lean: async () => user,
      };
    },
  });

  return () => {
    User.findById = original;
  };
}

test('requireAuth rejects requests without a bearer token', async () => {
  const res = mockResponse();
  const decoded = await requireAuth({ headers: {} }, res);

  assert.equal(decoded, null);
  assert.equal(res.statusCode, 403);
  assert.match(res.body.message, /No token/);
});

test('requireAuth rejects malformed tokens', async () => {
  const res = mockResponse();
  const decoded = await requireAuth(
    { headers: { authorization: 'Bearer not-a-real-token' } },
    res
  );

  assert.equal(decoded, null);
  assert.equal(res.statusCode, 401);
  assert.match(res.body.message, /Invalid token/);
});

test('requireAuth blocks unverified accounts even when the JWT is valid', async () => {
  const restore = stubUserLookup({
    _id: USER_ID,
    email: 'learner@example.com',
    isEmailVerified: false,
    createdAt: new Date('2026-12-09T00:00:00.000Z'),
  });
  const res = mockResponse();

  try {
    const decoded = await requireAuth(
      { headers: { authorization: `Bearer ${tokenFor()}` } },
      res
    );

    assert.equal(decoded, null);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.code, 'EMAIL_NOT_VERIFIED');
    assert.equal(res.body.requiresEmailVerification, true);
  } finally {
    restore();
  }
});

test('requireAuth allows verified accounts', async () => {
  const restore = stubUserLookup({
    _id: USER_ID,
    email: 'learner@example.com',
    isEmailVerified: true,
  });

  try {
    const decoded = await requireAuth(
      { headers: { authorization: `Bearer ${tokenFor()}` } },
      mockResponse()
    );

    assert.ok(decoded);
    assert.equal(decoded.userId, USER_ID);
    assert.equal(decoded.isEmailVerified, true);
  } finally {
    restore();
  }
});

test('authMiddleware blocks unverified accounts and never calls next', async () => {
  const restore = stubUserLookup({
    _id: USER_ID,
    email: 'learner@example.com',
    isEmailVerified: false,
    createdAt: new Date('2026-12-09T00:00:00.000Z'),
  });
  const res = mockResponse();
  let nextCalled = false;

  try {
    await authMiddleware(
      { headers: { authorization: `Bearer ${tokenFor()}` } },
      res,
      () => {
        nextCalled = true;
      }
    );

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.code, 'EMAIL_NOT_VERIFIED');
  } finally {
    restore();
  }
});

test('authMiddleware lets verified accounts through', async () => {
  const restore = stubUserLookup({
    _id: USER_ID,
    email: 'learner@example.com',
    isEmailVerified: true,
  });
  const req = { headers: { authorization: `Bearer ${tokenFor()}` } };
  let nextCalled = false;

  try {
    await authMiddleware(req, mockResponse(), () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.user.isEmailVerified, true);
  } finally {
    restore();
  }
});

test('optionalAuth returns null when no token is present', async () => {
  assert.equal(await optionalAuth({ headers: {} }), null);
});

test('optionalAuth swallows invalid tokens instead of throwing', async () => {
  assert.equal(
    await optionalAuth({ headers: { authorization: 'Bearer invalid' } }),
    null
  );
});

test('optionalAuth treats unverified accounts as anonymous', async () => {
  const restore = stubUserLookup({
    _id: USER_ID,
    email: 'learner@example.com',
    isEmailVerified: false,
    createdAt: new Date('2026-12-09T00:00:00.000Z'),
  });

  try {
    const decoded = await optionalAuth({
      headers: { authorization: `Bearer ${tokenFor()}` },
    });
    assert.equal(decoded, null);
  } finally {
    restore();
  }
});
