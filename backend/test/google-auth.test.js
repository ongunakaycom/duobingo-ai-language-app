const test = require('node:test');
const assert = require('node:assert/strict');

process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
process.env.ADMIN_NOTIFY_EMAIL = 'admin@example.com';

// Gmail config needed for the admin-notification code path in findOrCreateGoogleUser.
process.env.GMAIL_CLIENT_ID = 'test-gmail-client-id';
process.env.GMAIL_CLIENT_SECRET = 'test-gmail-secret';
process.env.GMAIL_REFRESH_TOKEN = 'test-refresh-token';
process.env.GMAIL_SENDER = 'sender@example.com';

// Mock global fetch so the admin notification (Gmail API) can succeed without network.
const originalFetch = globalThis.fetch;
let fetchHandler = null;
globalThis.fetch = async (url, opts) => {
  if (fetchHandler) return fetchHandler(String(url), opts);
  return originalFetch(url, opts);
};

const { client, verifyIdToken, findOrCreateGoogleUser } = require('../services/auth/googleAuth');
const AuthError = require('../services/auth/AuthError');

function stubVerifyIdToken(payload) {
  client.verifyIdToken = async () => ({ getPayload: () => payload });
}

function stubVerifyIdTokenError() {
  client.verifyIdToken = async () => {
    throw new Error('invalid token');
  };
}

const GOOD_PAYLOAD = {
  iss: 'accounts.google.com',
  email: 'User@Ongunakay.COM',
  email_verified: true,
  sub: 'google-sub-123',
  name: 'Test User',
  picture: 'https://example.com/pic.jpg',
};

function makeUserModel({ findOneByGoogleSub, findOneByEmail, createImpl } = {}) {
  return {
    findOne: async (query) => {
      if (query && query.googleSub) return findOneByGoogleSub;
      if (query && query.email) return findOneByEmail;
      return null;
    },
    create: async (data) => {
      if (createImpl) return createImpl(data);
      return {
        ...data,
        _id: 'mock-user-id',
        createdAt: new Date(),
        save: async () => {},
      };
    },
  };
}

function successfulFetch() {
  fetchHandler = async (url) => {
    if (String(url).includes('oauth2.googleapis.com/token')) {
      return { ok: true, json: async () => ({ access_token: 'token', expires_in: 3600 }) };
    }
    if (String(url).includes('gmail.googleapis.com/gmail/v1/users/me/messages/send')) {
      return { ok: true, json: async () => ({ id: 'msg-123' }) };
    }
    return { ok: false, status: 500, json: async () => ({ error: { message: 'fail' } }) };
  };
}

function failingFetch() {
  fetchHandler = async () => ({
    ok: false,
    status: 500,
    json: async () => ({ error: { message: 'gmail down' } }),
  });
}

test.afterEach(() => {
  fetchHandler = null;
});

// ===========================================================================
// verifyIdToken
// ===========================================================================

test('googleAuth: verifyIdToken returns a normalized profile for a valid token', async () => {
  stubVerifyIdToken(GOOD_PAYLOAD);

  const profile = await verifyIdToken('any-credential');

  assert.equal(profile.email, 'user@ongunakay.com');
  assert.equal(profile.googleSub, 'google-sub-123');
  assert.equal(profile.name, 'Test User');
  assert.equal(profile.emailVerified, true);
  assert.equal(profile.hostedDomain, null);
});

test('googleAuth: verifyIdToken rejects an unverifiable token with 401', async () => {
  stubVerifyIdTokenError();

  await assert.rejects(
    verifyIdToken('bad-credential'),
    (err) => err instanceof AuthError && err.code === 'GOOGLE_TOKEN_INVALID' && err.status === 401
  );
});

test('googleAuth: verifyIdToken rejects missing email with 401', async () => {
  stubVerifyIdToken({ ...GOOD_PAYLOAD, email: undefined });

  await assert.rejects(
    verifyIdToken('c'),
    (err) => err.code === 'GOOGLE_NO_EMAIL' && err.status === 401
  );
});

test('googleAuth: verifyIdToken rejects unverified email with 401', async () => {
  stubVerifyIdToken({ ...GOOD_PAYLOAD, email_verified: false });

  await assert.rejects(
    verifyIdToken('c'),
    (err) => err.code === 'GOOGLE_EMAIL_NOT_VERIFIED' && err.status === 401
  );
});

test('googleAuth: verifyIdToken rejects missing sub with 401', async () => {
  stubVerifyIdToken({ ...GOOD_PAYLOAD, sub: undefined });

  await assert.rejects(
    verifyIdToken('c'),
    (err) => err.code === 'GOOGLE_NO_SUB' && err.status === 401
  );
});

test('googleAuth: verifyIdToken rejects untrusted issuer with 401', async () => {
  stubVerifyIdToken({ ...GOOD_PAYLOAD, iss: 'https://evil.example.com' });

  await assert.rejects(
    verifyIdToken('c'),
    (err) => err.code === 'GOOGLE_TOKEN_INVALID' && err.status === 401
  );
});

// ===========================================================================
// findOrCreateGoogleUser — Case C: brand-new Google user
// ===========================================================================

test('googleAuth: Case C creates a new verified Google-only user and sends admin notification', async () => {
  successfulFetch();
  const UserModel = makeUserModel({ findOneByGoogleSub: null, findOneByEmail: null });

  const result = await findOrCreateGoogleUser({
    profile: {
      email: 'user@ongunakay.com',
      googleSub: 'google-sub-123',
      name: 'Test User',
      emailVerified: true,
    },
    UserModel,
  });

  assert.equal(result.isNew, true);
  assert.equal(result.merged, false);
  assert.equal(result.adminNotificationSent, true);
  assert.equal(result.user.email, 'user@ongunakay.com');
  assert.equal(result.user.googleSub, 'google-sub-123');
  assert.equal(result.user.password, null);
  assert.equal(result.user.authProvider, 'google');
  assert.equal(result.user.isEmailVerified, true);
});

test('googleAuth: Case C admin notification failure does not block sign-in', async () => {
  failingFetch();
  const UserModel = makeUserModel({ findOneByGoogleSub: null, findOneByEmail: null });

  const result = await findOrCreateGoogleUser({
    profile: {
      email: 'user@ongunakay.com',
      googleSub: 'google-sub-123',
      name: 'Test User',
      emailVerified: true,
    },
    UserModel,
  });

  assert.equal(result.isNew, true);
  assert.equal(result.adminNotificationSent, false);
  assert.equal(result.user.password, null);
});

// ===========================================================================
// findOrCreateGoogleUser — Case A: existing account merge by email
// ===========================================================================

test('googleAuth: Case A merges Google into existing local (password) account -> hybrid', async () => {
  const existing = {
    _id: 'existing-id',
    email: 'user@ongunakay.com',
    password: 'hashed-password',
    authProvider: 'local',
    googleSub: null,
    isEmailVerified: false,
    username: 'olduser',
    save: async () => {},
  };
  const UserModel = makeUserModel({
    findOneByGoogleSub: null,
    findOneByEmail: existing,
  });

  const result = await findOrCreateGoogleUser({
    profile: {
      email: 'USER@ONGUNAKAY.COM',
      googleSub: 'google-sub-123',
      name: 'Test User',
      emailVerified: true,
    },
    UserModel,
  });

  assert.equal(result.isNew, false);
  assert.equal(result.merged, true);
  assert.equal(result.adminNotificationSent, false);
  assert.equal(result.user.authProvider, 'hybrid');
  assert.equal(result.user.googleSub, 'google-sub-123');
  assert.equal(result.user.isEmailVerified, true);
  // existing password preserved
  assert.equal(result.user.password, 'hashed-password');
});

test('googleAuth: Case A keeps hybrid provider on an existing hybrid account', async () => {
  const existing = {
    _id: 'hybrid-id',
    email: 'user@ongunakay.com',
    password: 'hashed-password',
    authProvider: 'hybrid',
    googleSub: 'old-sub',
    isEmailVerified: true,
    username: 'olduser',
    save: async () => {},
  };
  const UserModel = makeUserModel({
    findOneByGoogleSub: null,
    findOneByEmail: existing,
  });

  const result = await findOrCreateGoogleUser({
    profile: {
      email: 'user@ongunakay.com',
      googleSub: 'google-sub-123',
      name: 'Test User',
      emailVerified: true,
    },
    UserModel,
  });

  assert.equal(result.merged, true);
  assert.equal(result.user.authProvider, 'hybrid');
});

// ===========================================================================
// findOrCreateGoogleUser — existing Google account returns unchanged
// ===========================================================================

test('googleAuth: existing Google account by googleSub returns without merge or notification', async () => {
  const existing = {
    _id: 'google-id',
    email: 'user@ongunakay.com',
    password: null,
    authProvider: 'google',
    googleSub: 'google-sub-123',
    isEmailVerified: true,
    save: async () => {},
  };
  const UserModel = makeUserModel({ findOneByGoogleSub: existing });

  const result = await findOrCreateGoogleUser({
    profile: {
      email: 'user@ongunakay.com',
      googleSub: 'google-sub-123',
      name: 'Test User',
      emailVerified: true,
    },
    UserModel,
  });

  assert.equal(result.isNew, false);
  assert.equal(result.merged, false);
  assert.equal(result.adminNotificationSent, false);
  assert.equal(result.user.authProvider, 'google');
});

// ===========================================================================
// Regression: Mongoose 9.x pre("save") hook must be promise-based (no `next`)
// ===========================================================================

test('regression: User pre("save") hook resolves without a `next` callback', async () => {
  const User = require('../models/User');

  // Locate the password-hashing pre-save hook on the compiled schema. It is
  // the anonymous async hook (Mongoose 9 promise-based: no `next` param).
  const saveHooks = User.schema.s.hooks._pres.get('save');
  const passwordHook = saveHooks.find(
    (h) => h.fn.constructor.name === 'AsyncFunction' && h.fn.length === 0 && h.fn.name === ''
  );
  assert.ok(passwordHook, 'expected an anonymous async pre("save") password hook');

  const hook = passwordHook.fn;

  // Google-only user: password is null -> hook must return early. Before the
  // fix this threw "TypeError: next is not a function" because `next` was
  // undefined for promise-based Mongoose 9 hooks.
  await hook.call({ isModified: () => false, password: null });

  // Local user: password set -> hook must hash and complete without `next`.
  await hook.call({ isModified: () => true, password: 'plain-password' });
});
