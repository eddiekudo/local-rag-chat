const express = require('express');
const cors = require('cors');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3001;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(cors({ origin: true, credentials: false }));
app.use(express.json({ limit: '10mb' }));

// Simple in-memory rate limiter (per IP, 30 req/min) with periodic cleanup
const rateMap = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [ip, hits] of rateMap) {
    const valid = hits.filter(t => now - t < 60000);
    if (valid.length === 0) rateMap.delete(ip);
    else rateMap.set(ip, valid);
  }
}, 60000);

function rateLimit(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  const max = 30;

  if (!rateMap.has(ip)) rateMap.set(ip, []);
  const hits = rateMap.get(ip).filter(t => now - t < 60000);
  if (hits.length >= max) return res.status(429).json({ error: 'Rate limit exceeded. Try again in a minute.' });
  hits.push(now);
  rateMap.set(ip, hits);
  next();
}

app.use('/api', rateLimit);

// Sentence-aware chunking
function chunkText(text, maxChunkSize = 500) {
  const sentences = text.replace(/\n{2,}/g, '\n').split(/(?<=[.!?])\s+|\n/);
  const chunks = [];
  let current = '';

  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;

    if (current.length + trimmed.length + 1 > maxChunkSize && current.length > 0) {
      chunks.push(current.trim());
      current = trimmed;
    } else {
      current += (current ? ' ' : '') + trimmed;
    }
  }
  if (current.trim().length > 20) chunks.push(current.trim());
  return chunks;
}

// Simple keyword relevance scoring (optimized: no regex per chunk)
function getRelevantChunks(query, chunks, topK = 5) {
  const queryWords = query.toLowerCase().split(/\W+/).filter(w => w.length > 2);
  if (queryWords.length === 0) return chunks.slice(0, topK);

  const scored = chunks.map(chunk => {
    const lower = chunk.toLowerCase();
    let score = 0;
    for (const word of queryWords) {
      let idx = 0;
      while ((idx = lower.indexOf(word, idx)) !== -1) { score++; idx += word.length; }
    }
    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map(s => s.chunk);
}

// PDF upload - extract text and return chunks
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file provided' });
    if (req.file.mimetype !== 'application/pdf') return res.status(400).json({ error: 'Only PDF files are supported' });
    if (req.file.size > 20 * 1024 * 1024) return res.status(400).json({ error: 'File too large (max 20MB)' });

    const data = await pdfParse(req.file.buffer);
    const chunks = chunkText(data.text);

    res.json({
      filename: req.file.originalname,
      pages: data.numpages,
      chunks,
      totalChars: data.text.length
    });
  } catch (err) {
    console.error('PDF parse error:', err.message);
    res.status(500).json({ error: 'Failed to parse PDF. Ensure the file is a valid, non-encrypted PDF.' });
  }
});

// Chat streaming endpoint
app.post('/api/chat', async (req, res) => {
  const { messages, provider, baseUrl, model, context } = req.body;

  // Extract API key from Authorization header
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'API key required. Send it in the Authorization header.' });
  }
  const apiKey = authHeader.slice(7);

  // Validate request
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Messages array is required' });
  }
  if (!provider) return res.status(400).json({ error: 'Provider is required' });

  // Get relevant chunks for the latest user message
  let lastUserMsg = null;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'user') { lastUserMsg = messages[i]; break; }
  }
  let relevantContext = context || '';
  if (lastUserMsg && context) {
    const allChunks = context.split('\n\n').filter(c => c.trim());
    const relevant = getRelevantChunks(lastUserMsg.content, allChunks, 5);
    relevantContext = relevant.length > 0 ? relevant.join('\n\n') : context.slice(0, 4000);
  }

  // Configure provider
  let config = { apiKey };
  let modelName = model;

  if (provider === 'openrouter') {
    config.baseURL = 'https://openrouter.ai/api/v1';
    config.defaultHeaders = { 'HTTP-Referer': 'http://localhost:5173', 'X-OpenRouter-Title': 'PolicyCompass' };
    modelName = model || 'google/gemma-3-1b-it:free';
  } else if (provider === 'openai') {
    config.baseURL = 'https://api.openai.com/v1';
    modelName = model || 'gpt-4o-mini';
  } else if (provider === 'custom') {
    if (!baseUrl) return res.status(400).json({ error: 'Base URL required for custom provider' });
    config.baseURL = baseUrl;
    modelName = model || 'default';
  } else {
    return res.status(400).json({ error: 'Invalid provider. Use: openrouter, openai, or custom' });
  }

  const openai = new OpenAI(config);

  const systemPrompt = `You are PolicyCompass, an AI HR assistant. Answer questions using ONLY the policy context provided below. Give clear, direct answers in Markdown format.

RULES:
1. If the answer is not in the provided context, say: "I cannot find the answer to this in the current policies."
2. Cite sources at the end in a "CITATIONS:" section formatted as: [1] Source | "quote"
3. Be concise and helpful. Do not make up information.

Policy context:
${relevantContext || 'No documents uploaded yet. Please upload a PDF policy document first.'}`;

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  try {
    const stream = await openai.chat.completions.create({
      model: modelName,
      stream: true,
      messages: [{ role: 'system', content: systemPrompt }, ...messages]
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    const status = err.status || err.statusCode || 500;
    let message = 'LLM request failed.';
    if (status === 401) message = 'Invalid API key. Please check your key in settings.';
    else if (status === 429) message = 'Rate limited by the AI provider. Wait a moment and try again.';
    else if (status === 404) message = `Model "${modelName}" not found. Check your model name.`;
    else message = err.message || message;

    res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
    res.end();
  }
});

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => console.log(`PolicyCompass server running on http://localhost:${PORT}`));
