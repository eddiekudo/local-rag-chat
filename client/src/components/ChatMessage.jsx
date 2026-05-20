import { memo } from 'react';
import ReactMarkdown from 'react-markdown';

export default memo(function ChatMessage({ role, content }) {
  if (!content) return null;

  if (role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[75%] px-4 py-3 bg-blue-600 text-white rounded-2xl rounded-tr-sm shadow-md text-sm">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center shrink-0 shadow-sm">
        <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
      </div>
      <div className="max-w-[80%] px-4 py-3 bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-tl-sm shadow-sm">
        <div className="prose prose-sm dark:prose-invert max-w-none text-sm text-slate-800 dark:text-slate-200">
          <ReactMarkdown>{content}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
});
