import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(__dirname, '../src');

test('router registers /verify-email and guards against invalid stored tokens', async () => {
  const routerSource = await fs.readFile(path.join(srcDir, 'router.js'), 'utf8');
  assert.match(routerSource, /path:\s*['"]\/verify-email['"]/);
  assert.match(routerSource, /VerifyEmail/);
  assert.match(routerSource, /token\s*!==\s*['"]undefined['"]/);
});

test('axios client only stores JWT when present and exposes verification helpers', async () => {
  const axiosSource = await fs.readFile(path.join(srcDir, 'axios.js'), 'utf8');
  assert.match(axiosSource, /if\s*\(res\.data\?\.token\)/);
  assert.match(axiosSource, /EMAIL_NOT_VERIFIED/);
  assert.match(axiosSource, /verifyEmail/);
  assert.match(axiosSource, /resendVerification/);
});

test('login and verification views handle unverified accounts and resend flow', async () => {
  const landingSource = await fs.readFile(
    path.join(srcDir, 'components/landing/LandingNew.vue'),
    'utf8'
  );
  const formSource = await fs.readFile(
    path.join(srcDir, 'components/login/LoginForm.vue'),
    'utf8'
  );
  const verifySource = await fs.readFile(
    path.join(srcDir, 'views/VerifyEmail.vue'),
    'utf8'
  );

  assert.match(landingSource, /EMAIL_NOT_VERIFIED/);
  assert.match(landingSource, /requiresEmailVerification/);
  assert.match(landingSource, /resendVerification/);

  assert.match(formSource, /resend-verification/);
  assert.match(formSource, /Resend verification email/);

  assert.ok(verifySource.startsWith('<template>'));
  assert.match(verifySource, /\/auth\/verify-email/);
  assert.match(verifySource, /\/auth\/resend-verification/);
});
