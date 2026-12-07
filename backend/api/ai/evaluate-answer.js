// api/ai/evaluate-answer.js
const { callGroqJSON } = require('../../services/ai/groq');
const { EvaluationSchema, validate } = require('../../services/ai/schemas');
const { logMistake, findSimilarMistakes } = require('../../services/ai/vector');
const { optionalAuth } = require('../../middleware/requireAuth');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const decoded = await optionalAuth(req);
    const userId = decoded?.userId || 'anonymous';

    const { sentence, targetRule = 'general' } = req.body || {};
    if (!sentence || typeof sentence !== 'string' || sentence.length < 2) {
      return res.status(400).json({ error: 'sentence is required' });
    }

    let pastMistakes = [];
    if (userId !== 'anonymous') {
      try {
        pastMistakes = await findSimilarMistakes(userId, sentence, 5);
      } catch (error) {
        console.warn('[evaluate-answer] vector search skipped:', error.message);
        pastMistakes = [];
      }
    }

    const system = `You are a strict but encouraging CEFR-aligned language tutor.
Evaluate the learner's sentence for grammar, spelling, and naturalness.
Return ONLY valid JSON with this exact structure:
{
  "is_correct": boolean,
  "grammar_errors": [{"rule": string, "explanation": string}],
  "corrected": string,
  "cefr_level_estimate": "A1"|"A2"|"B1"|"B2"|"C1"|"C2",
  "encouragement": string (max 300 chars)
}
Rules:
- "is_correct" = true if no meaningful errors.
- "grammar_errors" = empty array if correct.
- "corrected" = the corrected version of the sentence.
- "encouragement" = short motivational message.`;

    const userPrompt = `Target rule: ${targetRule}
Learner's sentence: "${sentence}"
Relevant past mistakes: ${
      pastMistakes.length ? JSON.stringify(pastMistakes) : 'none'
    }

Evaluate now.`;

    const raw = await callGroqJSON({
      system,
      user: userPrompt,
      temperature: 0.3,
    });
    const result = validate(EvaluationSchema, raw);

    if (result.grammar_errors.length && userId !== 'anonymous') {
      for (const err of result.grammar_errors) {
        logMistake(userId, { rule: err.rule, text: sentence }).catch(() => {});
      }
    }

    return res.status(200).json({
      ...result,
      past_mistakes_used: pastMistakes.length,
      user: userId === 'anonymous' ? 'anonymous' : 'authenticated',
    });
  } catch (e) {
    console.error('[evaluate-answer] error:', e);
    return res.status(500).json({ error: 'Internal error', detail: e.message });
  }
};
