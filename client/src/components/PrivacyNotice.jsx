export default function PrivacyNotice({ onClose }) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg p-6 border border-slate-200 dark:border-slate-700 max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
            Privacy & Security
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl">&times;</button>
        </div>

        <div className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
          <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <p className="font-medium text-green-800 dark:text-green-300">Your data never leaves your machine.</p>
          </div>

          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">How your data flows</h3>
            <ul className="space-y-2 list-disc list-inside">
              <li><strong>PDF files</strong> — Processed in-memory on your local server. Text is extracted, chunked, and returned to your browser. The file is never saved to disk or sent anywhere.</li>
              <li><strong>API keys</strong> — Stored in your browser's localStorage only. Sent to your local server via Authorization header, then forwarded to your chosen AI provider. Never logged.</li>
              <li><strong>Chat messages</strong> — Stored in your browser's localStorage. Sent to your local server, which forwards them to the AI provider. Never stored server-side.</li>
              <li><strong>Document chunks</strong> — Stored in your browser's localStorage. Only relevant chunks (top 5 by keyword match) are sent per query.</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">What the server does NOT do</h3>
            <ul className="space-y-1 list-disc list-inside">
              <li>Does not store any files, messages, or keys</li>
              <li>Does not log request bodies or API keys</li>
              <li>Does not send data to any third party (only your chosen AI provider)</li>
              <li>Does not use cookies or tracking</li>
              <li>Has no database — fully stateless</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Third-party AI providers</h3>
            <p>When you ask a question, the relevant document chunks + your message are sent to your chosen AI provider (OpenRouter, OpenAI, or your custom endpoint). Review their privacy policies:</p>
            <ul className="mt-1 space-y-1">
              <li><a href="https://openrouter.ai/privacy" target="_blank" rel="noopener" className="text-blue-600 hover:underline">OpenRouter Privacy Policy</a></li>
              <li><a href="https://openai.com/policies/privacy-policy" target="_blank" rel="noopener" className="text-blue-600 hover:underline">OpenAI Privacy Policy</a></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Clear all data</h3>
            <p className="mb-2">Remove all stored data from your browser:</p>
            <button onClick={() => { localStorage.clear(); window.location.reload(); }}
              className="px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm font-medium rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 transition">
              Clear all local data & reload
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
