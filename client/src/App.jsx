import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';

// Lazy load modals (only loaded when opened)
const ApiKeySetup = lazy(() => import('./components/ApiKeySetup'));
const PdfUpload = lazy(() => import('./components/PdfUpload'));
const PrivacyNotice = lazy(() => import('./components/PrivacyNotice'));

// localStorage helpers
const load = (key, fallback) => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
const save = (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { if (e.name === 'QuotaExceededError') { console.warn('localStorage full, clearing old messages'); localStorage.removeItem('pc_messages'); } } };

export default function App() {
  const [apiConfig, setApiConfig] = useState(() => load('pc_api_config', null));
  const [showSetup, setShowSetup] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [documents, setDocuments] = useState(() => load('pc_documents', []));
  const [messages, setMessages] = useState(() => load('pc_messages', []));
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const [dark, setDark] = useState(() => load('pc_theme', null) === 'dark' || (!load('pc_theme', null) && window.matchMedia('(prefers-color-scheme: dark)').matches));
  const messagesEnd = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => { if (!apiConfig) setShowSetup(true); }, [apiConfig]);
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); save('pc_theme', dark ? 'dark' : 'light'); }, [dark]);
  useEffect(() => { messagesEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  useEffect(() => { save('pc_messages', messages.filter(m => m.content)); }, [messages]);
  useEffect(() => { save('pc_documents', documents); }, [documents]);

  const getContext = useCallback(() => documents.flatMap(d => d.chunks).join('\n\n'), [documents]);

  const clearChat = () => {
    if (abortRef.current) abortRef.current.abort();
    setMessages([]);
    setStreaming(false);
    setError('');
  };

  const sendMessage = async (text) => {
    if (!apiConfig) { setShowSetup(true); return; }
    if (documents.length === 0) { setError('Upload a PDF document first to start asking questions.'); return; }

    setError('');
    const userMsg = { role: 'user', content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setStreaming(true);

    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    const aiMsg = { role: 'assistant', content: '' };
    setMessages([...newMessages, aiMsg]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiConfig.apiKey}`
        },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, content: m.content })),
          provider: apiConfig.provider,
          baseUrl: apiConfig.baseUrl,
          model: apiConfig.model,
          context: getContext()
        }),
        signal: abortRef.current.signal
      });

      if (!res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const err = await res.json();
        throw new Error(err.error || `Server error (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullContent = '';
      let rafId = null;
      let pendingUpdate = false;

      // Throttled render: batch token updates to animation frames
      const flushUpdate = () => {
        pendingUpdate = false;
        setMessages(prev => [...prev.slice(0, -1), { role: 'assistant', content: fullContent }]);
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6);
          if (data === '[DONE]') break;
          try {
            const parsed = JSON.parse(data);
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.content) {
              fullContent += parsed.content;
              if (!pendingUpdate) {
                pendingUpdate = true;
                rafId = requestAnimationFrame(flushUpdate);
              }
            }
          } catch (e) {
            if (e.message && !e.message.includes('JSON')) throw e;
          }
        }
      }

      // Final flush
      if (rafId) cancelAnimationFrame(rafId);
      setMessages(prev => [...prev.slice(0, -1), { role: 'assistant', content: fullContent }]);

    } catch (err) {
      if (err.name === 'AbortError') return;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === 'assistant' && !last.content) return prev.slice(0, -1);
        return prev;
      });
      setError(err.message || 'Failed to connect to server. Is it running?');
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const handleUpload = (doc) => setDocuments(prev => [...prev, doc]);
  const removeDoc = (idx) => setDocuments(prev => prev.filter((_, i) => i !== idx));

  if (!apiConfig && !showSetup) return null;

  return (
    <div className="h-screen flex bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-slate-950 dark:to-slate-900">
      <Sidebar documents={documents} onUpload={() => setShowUpload(true)} onSettingsClick={() => setShowSetup(true)} onRemoveDoc={removeDoc} onPrivacyClick={() => setShowPrivacy(true)} />

      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl flex justify-between items-center">
          <div>
            <h1 className="font-semibold text-slate-900 dark:text-white text-sm">PolicyCompass</h1>
            <p className="text-xs text-slate-500">{documents.length} doc{documents.length !== 1 ? 's' : ''} loaded · {apiConfig?.provider || 'no provider'}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={clearChat} className="px-3 py-1.5 text-xs text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition" title="Clear chat">Clear</button>
            <button onClick={() => setDark(!dark)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-500">
              {dark ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>}
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-3 px-4 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex justify-between items-center">
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            <button onClick={() => setError('')} className="text-red-400 hover:text-red-600 ml-2">&times;</button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-14 h-14 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl flex items-center justify-center mb-4 shadow-sm">
                <svg className="w-7 h-7 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Ask your policy documents</h2>
              <p className="text-sm text-slate-500 max-w-md mb-6">
                {documents.length === 0
                  ? 'Upload a PDF policy document to get started. Your files are processed locally and never stored on any server.'
                  : 'Your documents are loaded. Ask any question and get answers grounded in your policies.'}
              </p>
              {documents.length > 0 && (
                <div className="flex flex-wrap gap-2 justify-center">
                  {['What are the key policies?', 'Summarize the main points', 'What are my rights?'].map(q => (
                    <button key={q} onClick={() => sendMessage(q)}
                      className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-sm text-blue-600 hover:border-blue-400 transition shadow-sm">
                      {q}
                    </button>
                  ))}
                </div>
              )}
              {documents.length === 0 && (
                <button onClick={() => setShowUpload(true)}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition shadow-md">
                  Upload your first PDF
                </button>
              )}
            </div>
          )}
          {messages.map((msg, i) => <ChatMessage key={i} role={msg.role} content={msg.content} />)}
          {streaming && messages[messages.length - 1]?.content === '' && (
            <div className="flex gap-3">
              <div className="w-8 h-8 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center animate-pulse">
                <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </div>
              <div className="px-4 py-3 bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-tl-sm">
                <div className="flex gap-1"><span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></span><span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:0.2s]"></span><span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:0.4s]"></span></div>
              </div>
            </div>
          )}
          <div ref={messagesEnd} />
        </div>

        <ChatInput onSend={sendMessage} disabled={streaming} />
      </main>

      <Suspense fallback={null}>
        {showSetup && <ApiKeySetup existing={apiConfig} onSave={(cfg) => { setApiConfig(cfg); save('pc_api_config', cfg); setShowSetup(false); }} onClose={() => apiConfig && setShowSetup(false)} />}
        {showUpload && <PdfUpload onUploaded={handleUpload} onClose={() => setShowUpload(false)} />}
        {showPrivacy && <PrivacyNotice onClose={() => setShowPrivacy(false)} />}
      </Suspense>
    </div>
  );
}
