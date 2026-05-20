# PolicyCompass 🧭

AI-powered HR policy assistant with RAG. Upload company PDFs, ask questions, get cited answers — all running locally on your machine.

![Node](https://img.shields.io/badge/Node.js-18+-green) ![React](https://img.shields.io/badge/React-18-blue) ![License](https://img.shields.io/badge/License-MIT-yellow)

## Privacy First

**Your data never leaves your machine** (except to the AI provider you choose).

- PDFs are processed in-memory — never saved to disk or uploaded anywhere
- API keys live in your browser's localStorage — never logged server-side
- The server is fully stateless — no database, no file storage, no tracking
- Only relevant document chunks are sent to the AI provider per query
- You can clear all local data with one click

## Features

- **Multi-provider LLM support** — OpenRouter (free models available), OpenAI, or any OpenAI-compatible API
- **Real PDF extraction** — Upload policy documents, text is extracted and chunked with sentence-aware splitting
- **Smart RAG** — Keyword relevance filtering sends only the top 5 most relevant chunks per query
- **Streaming responses** — Server-Sent Events for real-time AI output
- **Cited answers** — Every response references the source document
- **Persistent sessions** — Chat history and documents survive page refreshes (localStorage)
- **Dark/Light mode** — Follows system preference with manual toggle
- **Rate limiting** — 30 requests/minute per IP to prevent abuse
- **Security headers** — XSS protection, no-sniff, frame denial, referrer policy

## Quick Start

```bash
git clone https://github.com/YOUR_USERNAME/PolicyCompass.git
cd PolicyCompass

# Install all dependencies (server + client)
npm run install:all

# Start both server and client
npm run dev
```

Open **http://localhost:5173** → Enter your API key → Upload a PDF → Start asking questions.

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

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────┐
│   Browser   │────▶│  Express Server  │────▶│  AI Provider │
│             │◀────│  (localhost:3001) │◀────│  (your key)  │
└─────────────┘     └──────────────────┘     └──────────────┘
      │                      │
      │ localStorage:        │ In-memory only:
      │ • API config         │ • PDF text extraction
      │ • Chat history       │ • Chunk relevance scoring
      │ • Document chunks    │ • Request proxying
      │ • Theme preference   │
      └──────────────────────┘
```

**Data flow per query:**
1. User asks a question
2. Browser sends question + document chunks + API key to local server
3. Server scores chunks by keyword relevance, picks top 5
4. Server forwards question + relevant context to AI provider using your key
5. AI response streams back through server to browser
6. Nothing is stored server-side — ever

## Project Structure

```
PolicyCompass/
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

**Q: Is my data safe?**
A: Yes. The server processes everything in-memory and stores nothing. Your documents and API keys exist only in your browser's localStorage. The only external communication is between the server and your chosen AI provider.

**Q: Can I use this with a fully local LLM?**
A: Yes. Install [Ollama](https://ollama.com), run a model, then select "Custom" provider with base URL `http://localhost:11434/v1`. Zero data leaves your machine.

**Q: What happens if I clear my browser data?**
A: All documents, chat history, and API config will be gone. You'll need to re-upload your PDFs and re-enter your API key.

**Q: Can I deploy this for my team?**
A: Yes, but note that the current architecture stores documents client-side. For multi-user deployment, you'd want to add a database and authentication.

## License

MIT — see [LICENSE](./LICENSE)
