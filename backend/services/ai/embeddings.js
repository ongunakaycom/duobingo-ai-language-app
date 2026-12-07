// services/ai/embeddings.js
//
// Groq exposes chat completions but no embeddings endpoint. To keep MongoDB
// Atlas Vector Search working without reintroducing Gemini, mistake text is
// embedded locally with a deterministic feature-hashing scheme. It is not a
// replacement for a semantic embedding model, but it is dependency-free,
// privacy-preserving, and stable across requests. Point EMBEDDING_DIMENSIONS at
// the dimension configured on the Atlas `vector_index`.
const crypto = require('crypto');

const DEFAULT_DIMENSIONS = 768;

function getEmbeddingDimensions(dimensions = process.env.EMBEDDING_DIMENSIONS) {
  const parsed = Number(dimensions);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : DEFAULT_DIMENSIONS;
}

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKC')
    .trim();
}

function tokenize(text) {
  const matches = normalizeText(text).match(/[\p{L}\p{N}']+/gu);
  return matches || [];
}

function addFeature(vector, feature, weight) {
  const digest = crypto.createHash('sha256').update(feature).digest();
  const index = digest.readUInt32BE(0) % vector.length;
  const sign = digest[4] % 2 === 0 ? 1 : -1;
  vector[index] += sign * weight;
}

/**
 * Deterministic, L2-normalized embedding. Uses unigrams and bigrams so short
 * sentences still produce distinctive vectors for vector search.
 */
function embedTextSync(text, dimensions = process.env.EMBEDDING_DIMENSIONS) {
  const size = getEmbeddingDimensions(dimensions);
  const vector = new Array(size).fill(0);
  const tokens = tokenize(text);

  if (tokens.length === 0) {
    addFeature(vector, normalizeText(text) || '__empty__', 1);
  } else {
    for (let i = 0; i < tokens.length; i += 1) {
      addFeature(vector, `u:${tokens[i]}`, 1);
      if (i + 1 < tokens.length) {
        addFeature(vector, `b:${tokens[i]} ${tokens[i + 1]}`, 0.5);
      }
    }
  }

  let norm = 0;
  for (const value of vector) norm += value * value;
  norm = Math.sqrt(norm);

  if (norm === 0) {
    vector[0] = 1;
    return vector;
  }

  for (let i = 0; i < vector.length; i += 1) {
    vector[i] /= norm;
  }
  return vector;
}

async function embedText(text, dimensions) {
  return embedTextSync(text, dimensions);
}

module.exports = {
  DEFAULT_DIMENSIONS,
  embedText,
  embedTextSync,
  getEmbeddingDimensions,
  tokenize,
};
