# PolicyCompass 🧭

**Give your employees instant answers to company policy questions.**

Upload your HR, compliance, IT, or any internal policy documents — employees chat with the system and get accurate, cited answers in seconds. No more digging through 50-page PDFs or waiting for HR to reply.

Built for companies that want a private, self-hosted policy Q&A tool powered by RAG (Retrieval-Augmented Generation).

![Node](https://img.shields.io/badge/Node.js-18+-green) ![React](https://img.shields.io/badge/React-18-blue) ![License](https://img.shields.io/badge/License-MIT-yellow)

## Why This Exists

Employees waste hours searching through policy documents for simple answers:
- "How many sick days do I get?"
- "What's the reimbursement process for travel?"
- "Can I work remotely from another country?"
- "What's our data retention policy?"

**PolicyCompass lets them just ask.** Upload your company's policy PDFs, and employees get instant, cited answers through a chat interface — no training required.

## Privacy First

**Your company data never leaves your infrastructure** (except to the AI provider you choose).

- PDFs are processed in-memory — never saved to disk or uploaded anywhere
- API keys live in the browser's localStorage — never logged server-side
- The server is fully stateless — no database, no file storage, no tracking
- Only relevant document chunks are sent to the AI provider per query
- All local data can be cleared with one click
- Run with Ollama for **zero data leaving your network**

## Features

- **Multi-provider LLM support** — OpenRouter (free models available), OpenAI, Groq, Ollama, or any OpenAI-compatible API
- **Real PDF extraction** — Upload policy documents, text is extracted and chunked with sentence-aware splitting
- **Smart RAG** — Keyword relevance filtering sends only the top 5 most relevant chunks per query
- **Cited answers** — Every response references the source policy document so employees can verify
- **Streaming responses** — Server-Sent Events for real-time AI output
- **Persistent sessions** — Chat history and documents survive page refreshes (localStorage)
- **Dark/Light mode** — Follows system preference with manual toggle
- **Rate limiting** — 30 requests/minute per IP to prevent abuse
- **Security headers** — XSS protection, no-sniff, frame denial, referrer policy

## Quick Start

```bash
git clone https://github.com/eddiekudo/local-rag-chat.git
cd local-rag-chat

# Install all dependencies (server + client)
npm run install:all

# Start both server and client
npm run dev
```

Open **http://localhost:5173** → Enter your API key → Upload company policy PDFs → Employees start asking questions.

## How It Works (For Admins)

1. **Set up** — Clone, install, run locally or on an internal server
2. **Upload policies** — Drag-and-drop your HR handbook, compliance docs, IT policies, etc.
3. **Share with employees** — Point them to the URL; they ask questions in plain English
4. **Get cited answers** — The system finds the relevant policy sections and generates accurate answers with source references

## Getting an API Key

| Provider | How to get a key | Cost |
|----------|-----------------|------|
| **OpenRouter** | [openrouter.ai/keys](https://openrouter.ai/keys) | Free tier available |
| **OpenAI** | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | Pay-per-use |
| **Groq** | [console.groq.com/keys](https://console.groq.com/keys) | Free tier available |
| **Together** | [api.together.xyz](https://api.together.xyz/settings/api-keys) | Free tier available |
| **Ollama (local)** | [ollama.com](https://ollama.com) | Free (runs on your hardware) |

For Groq/Together/Ollama, select "Custom" provider and enter:
- **Base URL**: `https://api.groq.com/openai/v1` (Groq) or `http://localhost:11434/v1` (Ollama)
- **Model**: `llama-3.3-70b-versatile` (Groq) or `llama3` (Ollama)
- **API Key**: Your key (or `ollama` for local Ollama)

> 💡 **For maximum privacy**, use Ollama — everything runs on your own hardware with zero external API calls.

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────┐
│  Employee   │────▶│  Express Server  │────▶│  AI Provider │
│  Browser    │◀────│  (localhost:3001) │◀────│  (your key)  │
└─────────────┘     └──────────────────┘     └──────────────┘
      │                      │
      │ localStorage:        │ In-memory only:
      │ • API config         │ • PDF text extraction
      │ • Chat history       │ • Chunk relevance scoring
      │ • Policy chunks      │ • Request proxying
      │ • Theme preference   │
      └──────────────────────┘
```

**Data flow per query:**
1. Employee asks a policy question
2. Browser sends question + policy document chunks + API key to local server
3. Server scores chunks by keyword relevance, picks top 5 most relevant sections
4. Server forwards question + relevant policy context to AI provider
5. AI response streams back with cited answer
6. Nothing is stored server-side — ever

## Project Structure

```
local-rag-chat/
├── server/
│   └── index.js              # Express API (stateless)
├── client/
│   ├── src/
│   │   ├── App.jsx           # Main app with state management
│   │   └── components/
│   │       ├── ApiKeySetup.jsx   # Provider selection + key input
│   │       ├── ChatMessage.jsx   # Markdown-rendered messages
│   │       ├── ChatInput.jsx     # Input with send/abort
│   │       ├── PdfUpload.jsx     # Drag-and-drop PDF upload
│   │       ├── PrivacyNotice.jsx # Privacy explanation modal
│   │       └── Sidebar.jsx       # Document list + navigation
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
├── package.json
├── .gitignore
├── .env.example
├── LICENSE
└── README.md
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start server (3001) + client (5173) concurrently |
| `npm run server` | Start backend only |
| `npm run client` | Start frontend only |
| `npm run build` | Build frontend for production |
| `npm run install:all` | Install dependencies for both server and client |

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, react-markdown
- **Backend**: Express, OpenAI SDK (provider-agnostic), multer, pdf-parse
- **Security**: Rate limiting, security headers, auth via Bearer token, input validation
- **Storage**: Browser localStorage only (zero server-side persistence)

## FAQ

**Q: What kind of documents can I upload?**
A: Any PDF — HR handbooks, compliance policies, IT security guidelines, employee benefits docs, code of conduct, travel policies, etc.

**Q: Is our company data safe?**
A: Yes. The server processes everything in-memory and stores nothing. Documents and API keys exist only in the browser's localStorage. The only external communication is to your chosen AI provider. Use Ollama for fully air-gapped operation.

**Q: Can I use this with a fully local LLM (no data leaves our network)?**
A: Yes. Install [Ollama](https://ollama.com), run a model, then select "Custom" provider with base URL `http://localhost:11434/v1`. Zero data leaves your infrastructure.

**Q: Can I deploy this for my whole team?**
A: Yes. For multi-user deployment, you'd want to add a shared document store and authentication. The current version works great for small teams or as a single-admin setup where one person uploads policies and shares the URL.

**Q: Do employees need technical knowledge to use this?**
A: No. They just open the URL and type their question in plain English. The interface is as simple as any chat app.

## License

MIT — see [LICENSE](./LICENSE)
