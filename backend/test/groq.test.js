const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');

const {
  callGroqJSON,
  DEFAULT_ENDPOINT,
  DEFAULT_MODEL,
  getGroqConfig,
} = require('../services/ai/groq');
const { EvaluationSchema, validate } = require('../services/ai/schemas');
const {
  embedTextSync,
  getEmbeddingDimensions,
  tokenize,
} = require('../services/ai/embeddings');

const evaluation = {
  is_correct: false,
  grammar_errors: [{ rule: 'article', explanation: 'Use "an" before a vowel sound.' }],
  corrected: 'I ate an apple.',
  cefr_level_estimate: 'A2',
  encouragement: 'Nice try — keep going!',
};

function groqResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return payload;
    },
    async text() {
      return typeof payload === 'string' ? payload : JSON.stringify(payload);
    },
  };
}

test('Groq client reads GROQ_API_KEY and an optional GROQ_MODEL', () => {
  const config = getGroqConfig({
    GROQ_API_KEY: 'gsk_test',
    GROQ_MODEL: 'llama-3.1-8b-instant',
  });

  assert.equal(config.apiKey, 'gsk_test');
  assert.equal(config.model, 'llama-3.1-8b-instant');
  assert.equal(config.endpoint, DEFAULT_ENDPOINT);

  const defaults = getGroqConfig({ GROQ_API_KEY: 'gsk_test' });
  assert.equal(defaults.model, DEFAULT_MODEL);
  assert.throws(() => getGroqConfig({}), /GROQ_API_KEY missing/);
});

test('Groq client sends an OpenAI-compatible JSON request and parses the reply', async () => {
  let captured = null;
  const fetchImpl = async (url, options) => {
    captured = { url, options };
    return groqResponse({
      choices: [{ message: { content: JSON.stringify(evaluation) } }],
    });
  };

  const raw = await callGroqJSON({
    system: 'system prompt',
    user: 'learner sentence',
    temperature: 0.2,
    apiKey: 'gsk_test',
    model: 'llama-3.3-70b-versatile',
    fetchImpl,
  });

  assert.deepEqual(raw, evaluation);
  assert.equal(captured.url, DEFAULT_ENDPOINT);
  assert.equal(captured.options.method, 'POST');
  assert.equal(captured.options.headers.Authorization, 'Bearer gsk_test');
  assert.equal(captured.options.headers['Content-Type'], 'application/json');

  const body = JSON.parse(captured.options.body);
  assert.equal(body.model, 'llama-3.3-70b-versatile');
  assert.equal(body.temperature, 0.2);
  assert.deepEqual(body.response_format, { type: 'json_object' });
  assert.deepEqual(body.messages, [
    { role: 'system', content: 'system prompt' },
    { role: 'user', content: 'learner sentence' },
  ]);
});

test('Groq output is validated by the strict Zod schema', async () => {
  const fetchImpl = async () =>
    groqResponse({ choices: [{ message: { content: JSON.stringify(evaluation) } }] });

  const raw = await callGroqJSON({
    system: 'system',
    user: 'user',
    apiKey: 'gsk_test',
    fetchImpl,
  });

  const parsed = validate(EvaluationSchema, raw);
  assert.deepEqual(parsed, evaluation);

  const malformed = await callGroqJSON({
    system: 'system',
    user: 'user',
    apiKey: 'gsk_test',
    fetchImpl: async () =>
      groqResponse({
        choices: [
          {
            message: {
              content: JSON.stringify({ ...evaluation, cefr_level_estimate: 'Z9' }),
            },
          },
        ],
      }),
  });

  assert.throws(
    () => validate(EvaluationSchema, malformed),
    /Schema violation: cefr_level_estimate/
  );
});

test('Groq client surfaces HTTP and JSON parsing failures', async () => {
  await assert.rejects(
    () =>
      callGroqJSON({
        system: 'system',
        user: 'user',
        apiKey: 'gsk_test',
        fetchImpl: async () => groqResponse('rate limited', 429),
      }),
    /Groq request failed \(429\)/
  );

  await assert.rejects(
    () =>
      callGroqJSON({
        system: 'system',
        user: 'user',
        apiKey: 'gsk_test',
        fetchImpl: async () =>
          groqResponse({ choices: [{ message: { content: 'not-json' } }] }),
      }),
    /Failed to parse Groq completion as JSON/
  );

  await assert.rejects(
    () =>
      callGroqJSON({
        system: 'system',
        user: 'user',
        apiKey: 'gsk_test',
        fetchImpl: async () => groqResponse({ choices: [] }),
      }),
    /empty completion/
  );
});

test('no active AI code depends on Gemini or GEMINI_API_KEY', () => {
  const aiDir = path.join(__dirname, '..', 'services', 'ai');
  const files = readdirSync(aiDir)
    .filter((file) => file.endsWith('.js'))
    .map((file) => path.join(aiDir, file));

  files.push(path.join(__dirname, '..', 'api', 'ai', 'evaluate-answer.js'));

  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /(@google\/generative-ai|GEMINI_API_KEY|callGemini)/, file);
  }

  const packageJson = JSON.parse(
    readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8')
  );
  assert.equal(
    Object.prototype.hasOwnProperty.call(
      packageJson.dependencies || {},
      '@google/generative-ai'
    ),
    false
  );
  assert.equal(packageJson.dependencies.nodemailer, undefined, 'SMTP transport dependency is not used by Gmail API');
});

test('local embeddings are deterministic, normalized, and 768-dimensional', () => {
  assert.equal(getEmbeddingDimensions(), 768);

  const a = embedTextSync('I goed to school yesterday');
  const b = embedTextSync('I goed to school yesterday');
  const c = embedTextSync('She reads books every evening');

  assert.equal(a.length, 768);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);

  const norm = Math.sqrt(a.reduce((sum, value) => sum + value * value, 0));
  assert.ok(Math.abs(norm - 1) < 1e-9);
  assert.deepEqual(tokenize("I'm learning français!"), ["i'm", 'learning', 'français']);
});
