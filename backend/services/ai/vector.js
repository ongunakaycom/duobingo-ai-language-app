// services/ai/vector.js
const mongoose = require('mongoose');
const { embedText } = require('./embeddings');

// Serverless için idempotent bağlantı
async function ensureConnection() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI missing');
  // Use the database name from MONGO_URI instead of hardcoding DUOLINGO.
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
  });
}

const MistakeSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  rule: { type: String, required: true },
  text: { type: String, required: true },
  embedding: { type: [Number], required: true }, // 768-dim
  createdAt: { type: Date, default: Date.now },
});

const Mistake =
  mongoose.models.Mistake || mongoose.model('Mistake', MistakeSchema);

async function logMistake(userId, mistake) {
  try {
    await ensureConnection();
    const embedding = await embedText(mistake.text);
    await Mistake.create({
      userId,
      rule: mistake.rule,
      text: mistake.text,
      embedding,
    });
  } catch (e) {
    console.warn('[vector] logMistake failed:', e.message);
  }
}

async function findSimilarMistakes(userId, queryText, limit = 5) {
  try {
    await ensureConnection();
    const queryEmbedding = await embedText(queryText);
    const results = await Mistake.aggregate([
      {
        $vectorSearch: {
          index: 'vector_index',
          path: 'embedding',
          queryVector: queryEmbedding,
          numCandidates: 50,
          limit,
          filter: { userId },
        },
      },
      {
        $project: {
          _id: 0,
          rule: 1,
          text: 1,
          score: { $meta: 'vectorSearchScore' },
        },
      },
    ]);
    return results;
  } catch (e) {
    console.warn('[vector] findSimilarMistakes failed:', e.message);
    return [];
  }
}

module.exports = { Mistake, logMistake, findSimilarMistakes, ensureConnection };
