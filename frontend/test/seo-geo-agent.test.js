import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(frontendDir, '..');
const publicDir = path.join(frontendDir, 'public');

const productionUrl = 'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app';
const canonicalUrl = `${productionUrl}/`;

function readFrontend(relative) {
  return readFileSync(path.join(frontendDir, relative), 'utf8');
}
function readPublic(name) {
  return readFileSync(path.join(publicDir, name), 'utf8');
}

const indexHtml = readFrontend('index.html');
// Whitespace-collapsed copy for robust multi-line <meta>/<link> attribute matching.
const flatHtml = indexHtml.replace(/\s+/g, ' ');
const metaDescription =
  'Learn Spanish with Duobingo, an AI-powered language learning platform featuring Groq Llama 3.3 CEFR grammar feedback, vector mistake memory, XP streaks, and interactive lessons.';

function extractJsonLd(html) {
  const blocks = [];
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  let match;
  while ((match = re.exec(html)) !== null) {
    blocks.push(match[1]);
  }
  return blocks.map((block) => JSON.parse(block));
}

test('index.html declares <html lang="en">', () => {
  assert.match(indexHtml, /<html lang="en">/);
});

test('index.html has the required SEO title', () => {
  assert.match(
    indexHtml,
    /<title>Duobingo — AI-Powered Spanish &amp; Language Learning App<\/title>/,
  );
});

test('index.html has the required meta description', () => {
  const escaped = metaDescription.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  assert.match(
    flatHtml,
    new RegExp(`<meta name="description" content="${escaped}" />`),
  );
});

test('index.html has canonical URL and index/follow robots meta', () => {
  assert.match(
    flatHtml,
    /<link rel="canonical" href="https:\/\/duobingo-is-a-duolingo-inspired-web-application\.vercel\.app\/" \/>/,
  );
  assert.match(flatHtml, /<meta name="robots" content="index, follow/);
});

test('index.html exposes LLM discovery link tags (/llms.txt, /llms-full.txt)', () => {
  assert.match(
    flatHtml,
    /rel="alternate" type="text\/plain" title="LLM Summary" href="\/llms.txt" \/>/,
  );
  assert.match(
    flatHtml,
    /rel="alternate" type="text\/plain" title="LLM Full Documentation" href="\/llms-full.txt" \/>/,
  );
});

test('index.html has complete Open Graph tags', () => {
  assert.match(flatHtml, /<meta property="og:type" content="website" \/>/);
  assert.match(flatHtml, /<meta property="og:site_name" content="Duobingo" \/>/);
  assert.match(flatHtml, /<meta property="og:title" content="/);
  assert.match(flatHtml, /<meta property="og:description" content="/);
  assert.match(flatHtml, /<meta property="og:url" content="/);
  assert.match(flatHtml, /<meta property="og:locale" content="en_US" \/>/);
});

test('index.html has Twitter card tags', () => {
  assert.match(
    flatHtml,
    /<meta name="twitter:card" content="summary_large_image" \/>/,
  );
  assert.match(flatHtml, /<meta name="twitter:title" content="/);
  assert.match(flatHtml, /<meta name="twitter:description" content="/);
});

test('index.html has valid JSON-LD with @graph: WebSite, EducationalApplication, Person', () => {
  const graphs = extractJsonLd(indexHtml);
  assert.ok(graphs.length > 0, 'Expected at least one JSON-LD block');
  const graph = graphs[0]['@graph'];
  assert.ok(Array.isArray(graph) && graph.length >= 3, '@graph must contain at least 3 entities');

  const types = graph.map((entity) => entity['@type']);
  assert.ok(types.includes('WebSite'), 'WebSite entity missing');
  assert.ok(
    types.includes('EducationalApplication') || types.includes('SoftwareApplication'),
    'EducationalApplication/SoftwareApplication entity missing',
  );
  assert.ok(types.includes('Person'), 'Person entity missing');

  const website = graph.find((e) => e['@type'] === 'WebSite');
  assert.equal(website.name, 'Duobingo');
  assert.equal(website.url, canonicalUrl);
  assert.equal(website.inLanguage, 'en');

  const app = graph.find(
    (e) => e['@type'] === 'EducationalApplication' || e['@type'] === 'SoftwareApplication',
  );
  assert.equal(app.name, 'Duobingo');
  assert.equal(app.applicationCategory, 'EducationalApplication');
  assert.equal(app.operatingSystem, 'Web');
  assert.equal(app.offers.price, '0');
  assert.equal(app.offers.priceCurrency, 'USD');
  assert.equal(
    app.codeRepository,
    'https://github.com/ongunakaycom/duobingo-ai-language-app',
  );

  const person = graph.find((e) => e['@type'] === 'Person');
  assert.equal(person.name, 'Ongun Akay');
  assert.equal(person.url, 'https://github.com/ongunakaycom');
});

test('index.html has a semantic <noscript> fallback for non-JS crawlers', () => {
  assert.match(indexHtml, /<noscript>[\s\S]*<\/noscript>/);
  assert.match(indexHtml, /https:\/\/duolingo-vue-backend\.vercel\.app\/api/);
  assert.match(
    indexHtml,
    /https:\/\/github\.com\/ongunakaycom\/duobingo-ai-language-app/,
  );
});

test('robots.txt exists, is non-empty, allows AI crawlers, lists sitemap', () => {
  const robots = readPublic('robots.txt');
  assert.ok(robots.length > 0);
  for (const agent of [
    'Googlebot',
    'Bingbot',
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-Web',
    'PerplexityBot',
    'Google-Extended',
    'Applebot-Extended',
  ]) {
    assert.match(robots, new RegExp(`User-agent: ${agent}`));
  }
  assert.match(
    robots,
    new RegExp(`Sitemap: ${productionUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/sitemap.xml`),
  );
});

test('sitemap.xml exists, is non-empty, indexes canonical URL without fragment with weekly changefreq', () => {
  const sitemap = readPublic('sitemap.xml');
  assert.ok(sitemap.length > 0);
  assert.match(sitemap, /<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.match(sitemap, new RegExp(`<loc>${canonicalUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc>`));
  assert.match(sitemap, /<lastmod>/);
  assert.match(sitemap, /<changefreq>weekly<\/changefreq>/);
  assert.match(sitemap, /<\/urlset>/);
  // Hash fragments must never appear inside sitemap <loc> entries.
  const locMatches = sitemap.match(/<loc>([^<]+)<\/loc>/g) || [];
  for (const loc of locMatches) {
    assert.ok(!loc.includes('#'), `Sitemap loc must not contain a fragment: ${loc}`);
  }
});

test('llms.txt exists and is non-empty', () => {
  const llms = readPublic('llms.txt');
  assert.ok(llms.length > 0);
  assert.match(llms, /^# Duobingo — AI-Powered Language Learning Platform/m);
  assert.match(llms, /https:\/\/duobingo-is-a-duolingo-inspired-web-application\.vercel\.app/);
});

test('llms-full.txt exists and is non-empty', () => {
  const full = readPublic('llms-full.txt');
  assert.ok(full.length > 0);
  assert.match(full, /# Duobingo — Full Technical Documentation/);
  assert.match(full, /\/lessons/);
  assert.match(full, /\/ai\/evaluate-answer/);
});

test('.well-known/agent.json exists, is non-empty, valid JSON with required fields', () => {
  const agentJson = readPublic('.well-known/agent.json');
  assert.ok(agentJson.length > 0);
  const manifest = JSON.parse(agentJson);
  assert.equal(manifest.name, 'Duobingo');
  assert.equal(manifest.author, 'Ongun Akay');
  assert.equal(
    manifest.production_frontend_url,
    'https://duobingo-is-a-duolingo-inspired-web-application.vercel.app/',
  );
  assert.equal(
    manifest.backend_api_base_url,
    'https://duolingo-vue-backend.vercel.app/api',
  );
  assert.ok(Array.isArray(manifest.authentication));
  assert.ok(manifest.authentication.includes('JWT Bearer'));
  assert.ok(
    manifest.documentation.github ===
      'https://github.com/ongunakaycom/duobingo-ai-language-app',
  );
});

test('governance files exist: AGENTS.md, CODEOWNERS, CONTRIBUTING.md', () => {
  for (const relative of ['AGENTS.md', '.github/CODEOWNERS', 'CONTRIBUTING.md']) {
    assert.ok(
      readFileSync(path.join(repoRoot, relative), 'utf8').length > 0,
      `${relative} must exist and be non-empty`,
    );
  }
});

test('ruleset-main.json exists, is valid JSON, and targets main', () => {
  const ruleset = JSON.parse(readFileSync(path.join(repoRoot, 'scripts/github/ruleset-main.json'), 'utf8'));
  assert.ok(ruleset.name);
  assert.equal(ruleset.enforcement, 'active');
  const targets = [ruleset.target, ...(ruleset.conditions?.ref_name?.include || [])];
  assert.ok(
    targets.includes('refs/heads/main') || targets.includes('~DEFAULT_BRANCH'),
    'ruleset must target refs/heads/main or ~DEFAULT_BRANCH',
  );
  const hasPrRule = ruleset.rules.some((rule) => rule.type === 'pull_request');
  assert.ok(hasPrRule, 'ruleset must require a pull request');
  const hasStatusCheckRule = ruleset.rules.some(
    (rule) => rule.type === 'required_status_checks',
  );
  assert.ok(hasStatusCheckRule, 'ruleset must require status checks');
});
