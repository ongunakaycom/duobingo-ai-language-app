import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const configPath = path.join(repoRoot, 'vercel.json');
const workflowPath = path.join(repoRoot, '.github', 'workflows', 'deploy-frontend.yml');

const config = JSON.parse(readFileSync(configPath, 'utf8'));

function compileSpaRewrite(source) {
  const match = source.match(/^\/:path\((.*)\)$/s);
  assert.ok(match, `Unexpected SPA rewrite source: ${source}`);
  return new RegExp(`^/${match[1]}$`);
}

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

test('SPA fallback matches app routes but not static assets or locales', () => {
  const spaRewrite = (config.rewrites || []).find(
    (rewrite) => rewrite.destination === '/index.html'
  );
  assert.ok(spaRewrite, 'Expected an SPA fallback rewrite to /index.html');

  const matches = compileSpaRewrite(spaRewrite.source);

  for (const route of ['/lessons', '/dashboard', '/some/deep/route']) {
    assert.ok(matches.test(route), `Expected ${route} to fall back to index.html`);
  }

  for (const asset of [
    '/assets/index-abc123.js',
    '/assets/index-abc123.css',
    '/locales/en.json',
    '/locales/tr.json',
    '/api/auth/login',
    '/favicon.ico',
    '/manifest.json',
    '/robots.txt',
    '/logo192.png',
  ]) {
    assert.equal(matches.test(asset), false, `SPA fallback should not intercept ${asset}`);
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

  assert.match(headerValue('/locales/(.*)'), /max-age=3600/);
});

test('deploy workflow stays aligned with vercel.json', () => {
  const workflow = readFileSync(workflowPath, 'utf8');

  assert.match(workflow, /npm run build --workspace=frontend/);
  assert.match(workflow, /frontend\/dist\/index\.html/);
  assert.match(workflow, /cache-dependency-path: package-lock\.json/);
  assert.match(workflow, /VERCEL_PROJECT_ID_FRONTEND/);
  assert.match(workflow, /VERCEL_ORG_ID/);
});
