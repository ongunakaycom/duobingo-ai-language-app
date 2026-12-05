const test = require('node:test');
const assert = require('node:assert/strict');

const { EvaluationSchema, validate } = require('../services/ai/schemas');

const validEvaluation = {
  is_correct: false,
  grammar_errors: [{ rule: 'article', explanation: 'Use "an" before a vowel sound.' }],
  corrected: 'I ate an apple.',
  cefr_level_estimate: 'A2',
  encouragement: 'Nice try — keep going!',
};

test('EvaluationSchema accepts a well-formed evaluation', () => {
  const parsed = EvaluationSchema.parse(validEvaluation);
  assert.deepEqual(parsed, validEvaluation);
});

test('validate returns parsed data for valid payloads', () => {
  assert.deepEqual(validate(EvaluationSchema, validEvaluation), validEvaluation);
});

test('validate throws a descriptive error for malformed payloads', () => {
  assert.throws(
    () => validate(EvaluationSchema, { ...validEvaluation, is_correct: 'yes' }),
    /Schema violation: is_correct/
  );
});

test('EvaluationSchema rejects unknown CEFR levels', () => {
  const result = EvaluationSchema.safeParse({
    ...validEvaluation,
    cefr_level_estimate: 'Z9',
  });
  assert.equal(result.success, false);
});

test('EvaluationSchema caps encouragement length at 300 characters', () => {
  const result = EvaluationSchema.safeParse({
    ...validEvaluation,
    encouragement: 'a'.repeat(301),
  });
  assert.equal(result.success, false);
});
