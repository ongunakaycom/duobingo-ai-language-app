const test = require('node:test');
const assert = require('node:assert/strict');

const AuthError = require('../services/auth/AuthError');
const { registerUser } = require('../services/auth/registration');
const { authenticateUser } = require('../services/auth/login');
const { verifyEmailToken } = require('../services/auth/verifyEmail');
const { resendVerificationEmail } = require('../services/auth/resendVerification');
const {
  buildVerificationUrl,
  generateVerificationToken,
  getVerificationExpiry,
  hashVerificationToken,
  isValidVerificationToken,
} = require('../services/auth/verification');
const {
  buildVerificationEmail,
  getGmailConfig,
} = require('../services/email/mailer');

const HOUR = 60 * 60 * 1000;

function fakeUser(overrides = {}) {
  return {
    _id: '507f1f77bcf86cd799439011',
    email: 'learner@example.com',
    createdAt: new Date('2026-12-09T00:00:00.000Z'),
    isEmailVerified: false,
    emailVerificationTokenHash: null,
    emailVerificationExpires: null,
    emailVerificationLastSentAt: null,
    async save() {
      this.saved = true;
    },
    async comparePassword() {
      return true;
    },
    ...overrides,
  };
}

test('verification tokens are cryptographically random, hashed and expiring', () => {
  const tokenA = generateVerificationToken();
  const tokenB = generateVerificationToken();

  assert.match(tokenA, /^[a-f0-9]{64}$/);
  assert.notEqual(tokenA, tokenB);
  assert.equal(isValidVerificationToken(tokenA), true);
  assert.equal(isValidVerificationToken('short'), false);
  assert.equal(hashVerificationToken(tokenA).length, 64);

  const now = new Date('2026-01-01T00:00:00.000Z');
  assert.equal(
    getVerificationExpiry(now, 24).toISOString(),
    new Date(now.getTime() + 24 * HOUR).toISOString()
  );
});

test('buildVerificationUrl defaults to the production app, never localhost', () => {
  const original = process.env.APP_VERIFY_URL;
  delete process.env.APP_VERIFY_URL;

  try {
    const url = buildVerificationUrl('abc123');
    assert.match(
      url,
      /^https:\/\/duobingo-is-a-duolingo-inspired-web-application\.vercel\.app\//
    );
    assert.equal(url.includes('localhost'), false);
    assert.match(url, /token=abc123$/);
  } finally {
    if (original === undefined) delete process.env.APP_VERIFY_URL;
    else process.env.APP_VERIFY_URL = original;
  }
});

test('buildVerificationUrl appends the token to the configured hash route', () => {
  const original = process.env.APP_VERIFY_URL;
  process.env.APP_VERIFY_URL = 'http://localhost:8080/#/verify-email';

  try {
    const url = buildVerificationUrl('abc123');
    assert.equal(url, 'http://localhost:8080/#/verify-email?token=abc123');
  } finally {
    if (original === undefined) delete process.env.APP_VERIFY_URL;
    else process.env.APP_VERIFY_URL = original;
  }

  assert.match(
    buildVerificationUrl('abc123', 'https://example.com/verify?lang=en'),
    /token=abc123$/
  );
  assert.equal(
    buildVerificationUrl('abc123', 'https://example.com/verify?token={token}'),
    'https://example.com/verify?token=abc123'
  );
});

test('signup creates an unverified user and triggers the verification email sender', async () => {
  const created = [];
  let sent = null;
  const now = new Date('2026-01-01T00:00:00.000Z');

  const UserModel = {
    async findOne() {
      return null;
    },
    async create(payload) {
      const user = fakeUser(payload);
      created.push(user);
      return user;
    },
  };

  const result = await registerUser({
    email: '  Learner@Example.COM ',
    password: 'secret123',
    UserModel,
    now,
    ttlHours: 24,
    sendEmail: async (message) => {
      sent = message;
    },
  });

  assert.equal(created.length, 1);
  assert.equal(created[0].email, 'learner@example.com');
  assert.equal(created[0].isEmailVerified, false);
  assert.ok(created[0].emailVerificationTokenHash);
  assert.equal(
    created[0].emailVerificationExpires.toISOString(),
    new Date(now.getTime() + 24 * HOUR).toISOString()
  );

  assert.ok(sent);
  assert.equal(sent.to, 'learner@example.com');
  assert.ok(isValidVerificationToken(sent.token));
  assert.equal(
    created[0].emailVerificationTokenHash,
    hashVerificationToken(sent.token)
  );
  assert.ok(sent.verifyUrl.includes(encodeURIComponent(sent.token)));
  assert.equal(result.emailSent, true);
  assert.equal(result.token, undefined);
});

test('signup rejects duplicate verified accounts', async () => {
  const UserModel = {
    async findOne() {
      return fakeUser({ isEmailVerified: true });
    },
    async create() {
      throw new Error('should not create');
    },
  };

  await assert.rejects(
    () =>
      registerUser({
        email: 'learner@example.com',
        password: 'secret123',
        UserModel,
        sendEmail: async () => {},
      }),
    (error) => error instanceof AuthError && error.code === 'USER_ALREADY_EXISTS'
  );
});

test('signup reports an unverified duplicate without creating another account', async () => {
  const UserModel = {
    async findOne() {
      return fakeUser({ isEmailVerified: false });
    },
    async create() {
      throw new Error('should not create');
    },
  };

  await assert.rejects(
    () =>
      registerUser({
        email: 'learner@example.com',
        password: 'secret123',
        UserModel,
        sendEmail: async () => {},
      }),
    (error) =>
      error instanceof AuthError &&
      error.code === 'EMAIL_NOT_VERIFIED' &&
      error.status === 409
  );
});

test('signup surfaces a 502 when the verification email sender fails', async () => {
  const UserModel = {
    async findOne() {
      return null;
    },
    async create(payload) {
      return fakeUser(payload);
    },
  };

  await assert.rejects(
    () =>
      registerUser({
        email: 'learner@example.com',
        password: 'secret123',
        UserModel,
        sendEmail: async () => {
          throw new Error('Gmail API unavailable');
        },
      }),
    (error) =>
      error instanceof AuthError &&
      error.code === 'VERIFICATION_EMAIL_FAILED' &&
      error.status === 502
  );
});

test('login blocks unverified accounts with HTTP 403 and EMAIL_NOT_VERIFIED', async () => {
  const UserModel = {
    async findOne() {
      return fakeUser({ isEmailVerified: false, password: 'secret123' });
    },
  };

  await assert.rejects(
    () =>
      authenticateUser({
        email: 'Learner@Example.com',
        password: 'secret123',
        UserModel,
      }),
    (error) =>
      error instanceof AuthError &&
      error.status === 403 &&
      error.code === 'EMAIL_NOT_VERIFIED'
  );
});

test('login accepts verified accounts', async () => {
  const user = fakeUser({ isEmailVerified: true, password: 'secret123' });
  const UserModel = { async findOne() { return user; } };

  const result = await authenticateUser({
    email: 'learner@example.com',
    password: 'secret123',
    UserModel,
  });

  assert.equal(result, user);
});

test('login rejects wrong passwords', async () => {
  const UserModel = {
    async findOne() {
      return fakeUser({
        isEmailVerified: true,
        password: 'secret123',
        async comparePassword() {
          return false;
        },
      });
    },
  };

  await assert.rejects(
    () =>
      authenticateUser({
        email: 'learner@example.com',
        password: 'wrong',
        UserModel,
      }),
    (error) => error instanceof AuthError && error.code === 'INVALID_CREDENTIALS'
  );
});

test('email verification marks the user verified and clears token fields', async () => {
  const token = generateVerificationToken();
  const user = fakeUser({
    emailVerificationTokenHash: hashVerificationToken(token),
    emailVerificationExpires: new Date(Date.now() + HOUR),
  });

  const UserModel = {
    async findOne(query) {
      assert.equal(query.emailVerificationTokenHash, hashVerificationToken(token));
      return user;
    },
  };

  const verified = await verifyEmailToken({ token, UserModel });

  assert.equal(verified.isEmailVerified, true);
  assert.equal(verified.emailVerificationTokenHash, null);
  assert.equal(verified.emailVerificationExpires, null);
  assert.equal(verified.saved, true);
});

test('email verification rejects expired tokens and clears them', async () => {
  const token = generateVerificationToken();
  const user = fakeUser({
    emailVerificationTokenHash: hashVerificationToken(token),
    emailVerificationExpires: new Date(Date.now() - HOUR),
  });

  const UserModel = { async findOne() { return user; } };

  await assert.rejects(
    () => verifyEmailToken({ token, UserModel }),
    (error) =>
      error instanceof AuthError &&
      error.code === 'VERIFICATION_TOKEN_EXPIRED' &&
      error.extra.canResend === true
  );

  assert.equal(user.isEmailVerified, false);
  assert.equal(user.emailVerificationTokenHash, null);
  assert.equal(user.saved, true);
});

test('email verification rejects malformed tokens without touching the database', async () => {
  let queried = false;
  const UserModel = {
    async findOne() {
      queried = true;
      return null;
    },
  };

  await assert.rejects(
    () => verifyEmailToken({ token: 'nope', UserModel }),
    (error) => error instanceof AuthError && error.code === 'INVALID_VERIFICATION_TOKEN'
  );
  assert.equal(queried, false);
});

test('resend verification is rate-limited per account', async () => {
  const now = new Date('2026-01-01T00:00:00.000Z');
  const user = fakeUser({
    emailVerificationLastSentAt: new Date(now.getTime() - 10_000),
  });
  let sent = false;

  await assert.rejects(
    () =>
      resendVerificationEmail({
        email: 'learner@example.com',
        UserModel: { async findOne() { return user; } },
        sendEmail: async () => {
          sent = true;
        },
        now,
        cooldownMs: 60_000,
      }),
    (error) =>
      error instanceof AuthError &&
      error.status === 429 &&
      error.code === 'RESEND_RATE_LIMITED' &&
      error.extra.retryAfterSeconds > 0
  );

  assert.equal(sent, false);
});

test('resend verification issues a fresh token after the cooldown', async () => {
  const now = new Date('2026-01-01T00:00:00.000Z');
  const user = fakeUser({
    emailVerificationLastSentAt: new Date(now.getTime() - 120_000),
  });
  let sent = null;

  const result = await resendVerificationEmail({
    email: 'learner@example.com',
    UserModel: { async findOne() { return user; } },
    sendEmail: async (message) => {
      sent = message;
    },
    now,
    cooldownMs: 60_000,
    ttlHours: 12,
  });

  assert.equal(result.status, 'sent');
  assert.ok(sent);
  assert.ok(isValidVerificationToken(sent.token));
  assert.equal(user.emailVerificationTokenHash, hashVerificationToken(sent.token));
  assert.equal(
    user.emailVerificationExpires.toISOString(),
    new Date(now.getTime() + 12 * HOUR).toISOString()
  );
});

test('resend verification does not reveal unknown or verified accounts', async () => {
  const unknown = await resendVerificationEmail({
    email: 'missing@example.com',
    UserModel: { async findOne() { return null; } },
    sendEmail: async () => {
      throw new Error('must not send');
    },
  });
  assert.equal(unknown.status, 'unknown');

  const verified = await resendVerificationEmail({
    email: 'learner@example.com',
    UserModel: {
      async findOne() {
        return fakeUser({ isEmailVerified: true });
      },
    },
    sendEmail: async () => {
      throw new Error('must not send');
    },
  });
  assert.equal(verified.status, 'already_verified');
});

test('verification email HTML contains the confirmation link', () => {
  const message = buildVerificationEmail({
    to: 'learner@example.com',
    verifyUrl: 'https://example.com/#/verify-email?token=abc',
    expiresAt: new Date('2026-01-02T00:00:00.000Z'),
  });

  assert.equal(message.to, 'learner@example.com');
  assert.match(message.subject, /Verify your Duobingo email/);
  assert.match(message.text, /token=abc/);
  assert.match(message.html, /token=abc/);
});

test('Gmail API configuration requires OAuth credentials and a sender address', () => {
  const config = getGmailConfig({
    GMAIL_CLIENT_ID: 'client-id',
    GMAIL_CLIENT_SECRET: 'client-secret',
    GMAIL_REFRESH_TOKEN: 'refresh-token',
    GMAIL_SENDER: 'mailer@example.com',
    GMAIL_FROM_NAME: 'Duobingo',
  });

  assert.equal(config.clientId, 'client-id');
  assert.equal(config.clientSecret, 'client-secret');
  assert.equal(config.refreshToken, 'refresh-token');
  assert.equal(config.sender, 'mailer@example.com');
  assert.equal(config.fromName, 'Duobingo');

  assert.throws(() => getGmailConfig({}), /GMAIL_CLIENT_ID/);
});
