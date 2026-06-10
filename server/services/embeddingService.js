const DEFAULT_DIMS = Number(process.env.LOCAL_EMBEDDING_DIMS || 384);

const openAIRequest = async (path, body) => {
  const apiKey = process.env.OPENAI_API_KEY;
  const baseURL = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  if (!apiKey) return null;

  const response = await fetch(`${baseURL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.message || data?.message || `OpenAI request failed: ${response.status}`);
  return data;
};

const normalizeText = (text = '') => String(text || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/gi, ' ').trim();

// Free deterministic local embedding for development/demo mode.
// It is not as accurate as OpenAI embeddings, but it keeps the full RAG pipeline working without cost.
const createLocalEmbedding = (text = '', dims = DEFAULT_DIMS) => {
  const vector = new Array(dims).fill(0);
  const cleaned = normalizeText(text);
  if (!cleaned) return vector;

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  tokens.forEach((token, tokenIndex) => {
    let hash = 2166136261;
    for (let i = 0; i < token.length; i += 1) {
      hash ^= token.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const idx = Math.abs(hash) % dims;
    vector[idx] += 1;

    // Add small character n-gram signal for semantic-ish fuzzy matching.
    for (let i = 0; i < Math.max(1, token.length - 2); i += 1) {
      const tri = token.slice(i, i + 3);
      let triHash = 0;
      for (let j = 0; j < tri.length; j += 1) triHash = ((triHash << 5) - triHash) + tri.charCodeAt(j);
      vector[Math.abs(triHash + tokenIndex) % dims] += 0.25;
    }
  });

  const mag = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vector.map((v) => Number((v / mag).toFixed(8)));
};

const createEmbedding = async (text = '') => {
  const provider = (process.env.EMBEDDING_PROVIDER || (process.env.OPENAI_API_KEY ? 'openai' : 'local')).toLowerCase();
  const input = String(text || '').slice(0, 12000);

  if (provider === 'openai' && process.env.OPENAI_API_KEY) {
    const model = process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small';
    const result = await openAIRequest('/embeddings', { model, input });
    return result?.data?.[0]?.embedding || createLocalEmbedding(input);
  }

  return createLocalEmbedding(input);
};

const cosineSimilarity = (a = [], b = []) => {
  if (!a.length || !b.length) return 0;
  const n = Math.min(a.length, b.length);
  let dot = 0; let am = 0; let bm = 0;
  for (let i = 0; i < n; i += 1) {
    dot += Number(a[i] || 0) * Number(b[i] || 0);
    am += Number(a[i] || 0) ** 2;
    bm += Number(b[i] || 0) ** 2;
  }
  return dot / ((Math.sqrt(am) * Math.sqrt(bm)) || 1);
};

module.exports = {
  openAIRequest,
  createEmbedding,
  createLocalEmbedding,
  cosineSimilarity,
};
