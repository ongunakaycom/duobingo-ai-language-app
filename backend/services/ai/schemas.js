// services/ai/schemas.js
const { z } = require('zod');

const EvaluationSchema = z.object({
  is_correct: z.boolean(),
  grammar_errors: z
    .array(
      z.object({
        rule: z.string(),
        explanation: z.string(),
      })
    )
    .max(10),
  corrected: z.string(),
  cefr_level_estimate: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  encouragement: z.string().max(300),
});

function validate(schema, data) {
  const r = schema.safeParse(data);
  if (!r.success) {
    const issues = r.error.issues || r.error.errors || [];
    const msg = issues
      .map((e) => `${e.path.join('.')}: ${e.message}`)
      .join('; ');
    throw new Error(`Schema violation: ${msg}`);
  }
  return r.data;
}

module.exports = { EvaluationSchema, validate };