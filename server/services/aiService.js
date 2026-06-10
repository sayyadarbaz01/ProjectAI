const { openAIRequest, createEmbedding, cosineSimilarity } = require('./embeddingService');
const { TAX_SYSTEM_PROMPT } = require('../prompts/taxPrompts');

const buildMockAnswer = ({ question = '', context = [] }) => {
  const contextText = Array.isArray(context) && context.length
    ? context.slice(0, 3).map((item, index) => `${index + 1}. ${item.title || item.source || 'Source'}: ${String(item.text || '').slice(0, 260)}`).join('\n')
    : '';

  return [
    '**TaxFlow AI is running in free/local mode.**',
    '',
    `Your question: ${question}`,
    contextText ? `\nRelevant data found:\n${contextText}` : '\nNo matching uploaded document/context was found yet.',
    '',
    'Next action: upload PAN/Aadhaar/GST/Form 16 or add knowledge text, then ask again. Add OPENAI_API_KEY later for real AI answers.',
  ].join('\n');
};

const askAI = async ({ question, context = [], systemPrompt = TAX_SYSTEM_PROMPT, temperature = 0.2 }) => {
  const provider = (process.env.AI_PROVIDER || (process.env.OPENAI_API_KEY ? 'openai' : 'mock')).toLowerCase();
  const hasKey = Boolean(process.env.OPENAI_API_KEY);

  if (provider !== 'openai' || !hasKey) {
    return {
      provider: 'mock',
      answer: buildMockAnswer({ question, context }),
    };
  }

  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const contextText = Array.isArray(context)
    ? context.map((c, i) => `Source ${i + 1}: ${c.title || c.source || 'Untitled'}\n${String(c.text || '').slice(0, 3500)}`).join('\n\n')
    : String(context || '');

  const result = await openAIRequest('/chat/completions', {
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Context:\n${contextText || 'No context available.'}\n\nQuestion:\n${question}` },
    ],
    temperature,
  });

  return {
    provider: 'openai',
    answer: result?.choices?.[0]?.message?.content || '',
    usage: result?.usage,
  };
};

const askTaxAssistant = async ({ question, context = [] }) => {
  const result = await askAI({ question, context, systemPrompt: TAX_SYSTEM_PROMPT });
  return result.answer;
};

module.exports = {
  askAI,
  askTaxAssistant,
  createEmbedding,
  cosineSimilarity,
};
