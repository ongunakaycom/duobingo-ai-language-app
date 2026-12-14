import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const configPath = path.join(repoRoot, 'vercel.json');
const workflowPath = path.join(repoRoot, '.github', 'workflows', 'deploy-frontend.yml');

const config = JSON.parse(readFileSync(configPath, 'utf8'));

function headerValue(source) {
  const entry = (config.headers || []).find((header) => header.source === source);
  assert.ok(entry, `Missing headers entry for ${source}`);
  return entry.headers.map((header) => header.value).join(', ');
}

test('vercel.json builds the frontend workspace into frontend/dist', () => {
  assert.equal(config.buildCommand, 'npm run build');
  assert.equal(config.outputDirectory, 'frontend/dist');
  assert.equal(config.installCommand, 'npm install');
});

test('SPA fallback only rewrites explicit app routes', () => {
  const spaRewrites = (config.rewrites || []).filter(
    (rewrite) => rewrite.destination === '/index.html'
  );

  assert.ok(spaRewrites.length > 0, 'Expected explicit SPA rewrites to /index.html');
  assert.deepEqual(
    spaRewrites.map((rewrite) => rewrite.source).sort(),
    ['/dashboard', '/lessons']
  );

  for (const rewrite of spaRewrites) {
    assert.equal(
      rewrite.source.includes('.*'),
      false,
      `${rewrite.source} must not be a catch-all rewrite`
    );
  }

  for (const asset of [
    '/assets/index-abc123.js',
    '/assets/index-abc123.css',
    '/api/auth/login',
    '/favicon.ico',
    '/manifest.json',
    '/robots.txt',
    '/logo192.png',
  ]) {
    assert.equal(
      spaRewrites.some((rewrite) => rewrite.source === asset),
      false,
      `SPA fallback should not intercept ${asset}`
    );
  }
});

test('hashed assets are immutable and index.html is never cached', () => {
  const assetCache = headerValue('/assets/(.*)');
  assert.match(assetCache, /max-age=31536000/);
  assert.match(assetCache, /immutable/);

  for (const source of ['/', '/index.html']) {
    assert.match(headerValue(source), /no-cache/, `${source} must not be cached`);
    assert.match(headerValue(source), /no-store/);
  }

  assert.equal(
    (config.headers || []).some((header) => header.source === '/locales/(.*)'),
    false,
    'no /locales headers are shipped; locale JSON was removed entirely',
  );
});

test('deploy workflow stays aligned with vercel.json', () => {
  const workflow = readFileSync(workflowPath, 'utf8');

  assert.match(workflow, /npm run build --workspace=frontend/);
  assert.match(workflow, /frontend\/dist\/index\.html/);
  assert.match(workflow, /cache-dependency-path: package-lock\.json/);
  assert.match(workflow, /VERCEL_PROJECT_ID_FRONTEND/);
  assert.match(workflow, /VERCEL_ORG_ID/);
});

test('CSP permits Google Identity Services', () => {
  const cspEntry = (config.headers || []).find(
    (header) => header.source === '/(.*)'
  );
  assert.ok(cspEntry, 'Missing catch-all headers entry');
  const csp = cspEntry.headers.find((h) => h.key === 'Content-Security-Policy');
  assert.ok(csp, 'Missing Content-Security-Policy header');
  const value = csp.value;
  assert.match(value, /accounts\.google\.com/, 'CSP script-src must allow accounts.google.com');
  assert.match(value, /frame-src.*accounts\.google\.com/, 'CSP frame-src must allow accounts.google.com');
  assert.match(value, /connect-src.*accounts\.google\.com/, 'CSP connect-src must allow accounts.google.com');
});
