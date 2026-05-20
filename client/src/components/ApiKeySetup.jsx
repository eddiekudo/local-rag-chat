import { useState } from 'react';

const PROVIDERS = [
  { id: 'openrouter', name: 'OpenRouter', placeholder: 'sk-or-v1-...', hint: 'Free key at openrouter.ai/keys' },
  { id: 'openai', name: 'OpenAI', placeholder: 'sk-...', hint: 'From platform.openai.com/api-keys' },
  { id: 'custom', name: 'Custom', placeholder: 'your-api-key', hint: 'Any OpenAI-compatible API (Groq, Together, Ollama, etc.)' }
];

export default function ApiKeySetup({ onSave, onClose, existing }) {
  const [provider, setProvider] = useState(existing?.provider || 'openrouter');
  const [apiKey, setApiKey] = useState(existing?.apiKey || '');
  const [baseUrl, setBaseUrl] = useState(existing?.baseUrl || '');
  const [model, setModel] = useState(existing?.model || '');

  const current = PROVIDERS.find(p => p.id === provider);

  const handleSave = () => {
    if (!apiKey.trim()) return;
    onSave({ provider, apiKey: apiKey.trim(), baseUrl: baseUrl.trim(), model: model.trim() });
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6 border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">API Key Setup</h2>
              <p className="text-xs text-slate-500">Stored in your browser only — never sent to our server</p>
            </div>
          </div>
          {onClose && <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl">&times;</button>}
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 block">Provider</label>
            <div className="grid grid-cols-3 gap-2">
              {PROVIDERS.map(p => (
                <button key={p.id} onClick={() => setProvider(p.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${provider === p.id ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'}`}>
                  {p.name}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-2">{current.hint}</p>
          </div>

          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 block">API Key</label>
            <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)}
              placeholder={current.placeholder}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-slate-200" />
          </div>

          {provider === 'custom' && (
            <>
              <div>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 block">Base URL</label>
                <input value={baseUrl} onChange={e => setBaseUrl(e.target.value)}
                  placeholder="https://api.groq.com/openai/v1"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-slate-200" />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 block">Model Name</label>
                <input value={model} onChange={e => setModel(e.target.value)}
                  placeholder="llama-3.3-70b-versatile"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-slate-200" />
              </div>
            </>
          )}

          {provider !== 'custom' && (
            <div>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 block">Model <span className="text-slate-400">(optional)</span></label>
              <input value={model} onChange={e => setModel(e.target.value)}
                placeholder={provider === 'openrouter' ? 'google/gemma-3-1b-it:free' : 'gpt-4o-mini'}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-slate-200" />
            </div>
          )}

          <button onClick={handleSave} disabled={!apiKey.trim()}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-medium rounded-lg transition-all">
            Save & Start
          </button>
        </div>
      </div>
    </div>
  );
}
