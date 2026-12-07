// services/ai/groq.js
//
// Groq client (OpenAI-compatible chat completions). All AI evaluation now goes
// through https://api.groq.com/openai/v1/chat/completions instead of the
// retired Gemini SDK.
const DEFAULT_MODEL = 'llama-3.3-70b-versatile';
const DEFAULT_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

function getGroqConfig(env = process.env) {
  const apiKey = env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY missing');
  }
  return {
    apiKey,
    model: env.GROQ_MODEL || DEFAULT_MODEL,
    endpoint: env.GROQ_API_URL || DEFAULT_ENDPOINT,
  };
}

/**
 * Calls Groq with a JSON response format and returns the parsed object.
 *
 * `fetchImpl` is injectable so unit tests can exercise the request/response
 * contract without performing network IO.
 */
async function callGroqJSON({
  system,
  user,
  temperature = 0.3,
  model,
  apiKey,
  endpoint,
  fetchImpl = globalThis.fetch,
  timeoutMs = 8000,
}) {
  const config = apiKey ? { apiKey, model: model || DEFAULT_MODEL, endpoint: endpoint || DEFAULT_ENDPOINT } : getGroqConfig();
  const resolvedModel = model || config.model;
  const resolvedEndpoint = endpoint || config.endpoint;

  if (typeof fetchImpl !== 'function') {
    throw new Error('fetch is not available in this runtime');
  }

  const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout
    ? AbortSignal.timeout(timeoutMs)
    : undefined;

  const t0 = Date.now();
  const response = await fetchImpl(resolvedEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: resolvedModel,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      temperature,
      response_format: { type: 'json_object' },
    }),
    ...(signal ? { signal } : {}),
  });

  if (!response.ok) {
    let detail = '';
    try {
      detail = await response.text();
    } catch {
      detail = '';
    }
    throw new Error(`Groq request failed (${response.status})${detail ? `: ${detail}` : ''}`);
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error(`Groq returned invalid JSON: ${error.message}`);
  }

  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Groq returned an empty completion');
  }

  console.log(`[Groq] ok in ${Date.now() - t0}ms (model: ${resolvedModel})`);

  try {
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`Failed to parse Groq completion as JSON: ${error.message}`);
  }
}

module.exports = {
  DEFAULT_ENDPOINT,
  DEFAULT_MODEL,
  callGroqJSON,
  getGroqConfig,
};
