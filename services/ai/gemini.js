// services/ai/gemini.js
const { GoogleGenerativeAI } = require('@google/generative-ai');

let _client = null;
function client() {
  if (!_client) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY missing');
    }
    _client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return _client;
}

// JSON formatında yanıt ister
async function callGeminiJSON({ system, user, temperature = 0.3 }) {
  const model = client().getGenerativeModel({
    model: 'gemini-1.5-flash',
    systemInstruction: system,
    generationConfig: {
      temperature,
      responseMimeType: 'application/json',
    },
  });

  const t0 = Date.now();
  const r = await model.generateContent(user);
  console.log(`[Gemini] ok in ${Date.now() - t0}ms`);

  return JSON.parse(r.response.text());
}

// Metni vektöre çevirir (768 boyut)
async function embedText(text) {
  const model = client().getGenerativeModel({ model: 'text-embedding-004' });
  const r = await model.embedContent(text);
  return r.embedding.values;
}

module.exports = { callGeminiJSON, embedText };