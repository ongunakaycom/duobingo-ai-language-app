const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateManualSignupEmail,
  validateGoogleEmail,
  isDisposableDomain,
  isFreeWebmailDomain,
  isCorporateDomain,
} = require('../services/auth/emailPolicy');

// ---------------------------------------------------------------------------
// validateManualSignupEmail — manual (password-based) SIGNUP only
// ---------------------------------------------------------------------------

test('emailPolicy: corporate domain is allowed for manual signup', () => {
  const result = validateManualSignupEmail('user@ongunakay.com');
  assert.equal(result.ok, true);
  assert.equal(result.email, 'user@ongunakay.com');
  assert.equal(result.domain, 'ongunakay.com');
});

test('emailPolicy: corporate domain accepts subdomains and mixed case', () => {
  const result = validateManualSignupEmail('User@Example.COM');
  assert.equal(result.ok, true);
  assert.equal(result.email, 'user@example.com');
  assert.equal(result.domain, 'example.com');
});

test('emailPolicy: disposable domain is rejected with 400', () => {
  assert.throws(
    () => validateManualSignupEmail('user@mailinator.com'),
    (err) => err.code === 'DISPOSABLE_EMAIL_NOT_ALLOWED' && err.status === 400
  );
});

test('emailPolicy: gmail.com redirects to Google Sign-In with 400', () => {
  assert.throws(
    () => validateManualSignupEmail('user@gmail.com'),
    (err) => err.code === 'USE_GOOGLE_SIGNIN' && err.status === 400
  );
});

test('emailPolicy: googlemail.com redirects to Google Sign-In with 400', () => {
  assert.throws(
    () => validateManualSignupEmail('user@googlemail.com'),
    (err) => err.code === 'USE_GOOGLE_SIGNIN' && err.status === 400
  );
});

test('emailPolicy: other free webmail requires corporate email with 400', () => {
  assert.throws(
    () => validateManualSignupEmail('user@yahoo.com'),
    (err) => err.code === 'CORPORATE_EMAIL_REQUIRED' && err.status === 400
  );
});

test('emailPolicy: outlook.com requires corporate email with 400', () => {
  assert.throws(
    () => validateManualSignupEmail('user@outlook.com'),
    (err) => err.code === 'CORPORATE_EMAIL_REQUIRED' && err.status === 400
  );
});

test('emailPolicy: missing or invalid domain is invalid input with 400', () => {
  assert.throws(
    () => validateManualSignupEmail('not-an-email'),
    (err) => err.code === 'INVALID_INPUT' && err.status === 400
  );
  assert.throws(
    () => validateManualSignupEmail('@example.com'),
    (err) => err.code === 'INVALID_INPUT' && err.status === 400
  );
});

// ---------------------------------------------------------------------------
// validateGoogleEmail — Google OAuth sign-up defense-in-depth
// ---------------------------------------------------------------------------

test('emailPolicy: Google sign-up accepts gmail.com (free webmail allowed)', () => {
  const result = validateGoogleEmail('user@gmail.com');
  assert.equal(result.ok, true);
  assert.equal(result.domain, 'gmail.com');
});

test('emailPolicy: Google sign-up rejects disposable domain with 400', () => {
  assert.throws(
    () => validateGoogleEmail('user@mailinator.com'),
    (err) => err.code === 'DISPOSABLE_EMAIL_NOT_ALLOWED' && err.status === 400
  );
});

test('emailPolicy: Google sign-up rejects invalid email with 400', () => {
  assert.throws(
    () => validateGoogleEmail('not-an-email'),
    (err) => err.code === 'INVALID_INPUT' && err.status === 400
  );
});

// ---------------------------------------------------------------------------
// Domain helpers
// ---------------------------------------------------------------------------

test('emailPolicy: isDisposableDomain', () => {
  assert.equal(isDisposableDomain('mailinator.com'), true);
  assert.equal(isDisposableDomain('10minutemail.com'), true);
  assert.equal(isDisposableDomain('ongunakay.com'), false);
  assert.equal(isDisposableDomain('gmail.com'), false);
});

test('emailPolicy: isFreeWebmailDomain', () => {
  assert.equal(isFreeWebmailDomain('gmail.com'), true);
  assert.equal(isFreeWebmailDomain('yahoo.com'), true);
  assert.equal(isFreeWebmailDomain('outlook.com'), true);
  assert.equal(isFreeWebmailDomain('ongunakay.com'), false);
});

test('emailPolicy: isCorporateDomain', () => {
  assert.equal(isCorporateDomain('ongunakay.com'), true);
  assert.equal(isCorporateDomain('example.org'), true);
  assert.equal(isCorporateDomain('gmail.com'), false);
  assert.equal(isCorporateDomain('yahoo.com'), false);
  assert.equal(isCorporateDomain('mailinator.com'), false);
});
