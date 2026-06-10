# TaxFlow CA SaaS MVP - Fast Install Version

This version keeps the working SaaS MVP flow and removes slow default dependencies.

## What is included
- Super Admin dashboard
- Starter CA Plan / 10-client MVP limit
- Clients and Lead Client pages separated
- Client CRUD with revenue/pending fee blank-to-0 fix
- Document cards grouped by client name
- Multiple document upload visibility fix
- WhatsApp log-only / wa.me starter mode
- Razorpay/Cashfree-ready payment flow
- AI/OCR usage limit protection

## Install and run

### Frontend
```bash
npm install
npm run dev
```

Frontend URL:
```text
http://localhost:5173
```

### Backend
```bash
cd server
npm install
npm run dev
```

Backend URL:
```text
http://localhost:5000
```

## Fast install commands, if your internet is slow

Frontend:
```bash
npm install --no-audit --no-fund --progress=false
```

Backend:
```bash
cd server
npm install --no-audit --no-fund --progress=false
```

## Environment files

Create `.env` in root:
```env
VITE_API_URL=http://localhost:5000/api
```

Create `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/taxflow_saas
JWT_SECRET=change_this_secret
CLIENT_URL=http://localhost:5173
WHATSAPP_PROVIDER=log-only
PAYMENT_PROVIDER=mock
AI_PROVIDER=mock
OCR_PROVIDER=tesseract
```

## Important
Do not run `npm install` every time. Install once, then use only `npm run dev`.

## AI / RAG / Vector Search Setup

Default free development mode works without paid keys:

```env
AI_PROVIDER=mock
EMBEDDING_PROVIDER=local
VECTOR_SEARCH_PROVIDER=local
```

This enables the AI Assistant, prompt templates, local deterministic embeddings, local semantic search, document knowledge ingestion, RAG source lookup, reminder generation and document summarization without OpenAI cost.

For real OpenAI + MongoDB Atlas Vector Search later:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-your-key
OPENAI_MODEL=gpt-4o-mini
EMBEDDING_PROVIDER=openai
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
VECTOR_SEARCH_PROVIDER=mongodb_atlas
MONGODB_VECTOR_INDEX=knowledge_vector_index
```

Create this MongoDB Atlas Vector Search index on the `knowledgechunks` collection:

```json
{
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 1536, "similarity": "cosine" },
    { "type": "filter", "path": "ownerId" },
    { "type": "filter", "path": "clientId" }
  ]
}
```

AI APIs:

```text
GET  /api/ai/config
POST /api/ai/ask
POST /api/ai/knowledge
GET  /api/ai/knowledge/search?q=GST
POST /api/ai/summarize-document
POST /api/ai/generate-reminder
```
