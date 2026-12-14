const test = require('node:test');
const assert = require('node:assert/strict');

const { embedTextSync, getEmbeddingDimensions } = require('../services/ai/embeddings');
const { logMistake, findSimilarMistakes } = require('../services/ai/vector');

async function withoutEnv(name, fn) {
  const original = process.env[name];
  delete process.env[name];
  try {
    return await fn();
  } finally {
    if (original === undefined) delete process.env[name];
    else process.env[name] = original;
  }
}

test('local embeddings work without GEMINI_API_KEY', async () => {
  await withoutEnv('GEMINI_API_KEY', () => {
    const vector = embedTextSync('I goed to school yesterday');
    assert.equal(vector.length, getEmbeddingDimensions());
    const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
    assert.ok(Math.abs(norm - 1) < 1e-9);
  });
});

test('vector mistake memory degrades gracefully without MONGO_URI', async () => {
  await withoutEnv('MONGO_URI', async () => {
    await assert.doesNotReject(() =>
      logMistake('user-1', { rule: 'present simple', text: 'I goed to school' })
    );

    const results = await findSimilarMistakes('user-1', 'I goed to school');
    assert.deepEqual(results, []);
  });
});
