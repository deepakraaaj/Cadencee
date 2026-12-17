import { RefreshCw, Terminal } from 'lucide-react';
import { DebugSnippet } from '../types/coach';

interface DebugWorkbenchProps {
  snippet: DebugSnippet;
  isLoading: boolean;
  onRequestNewSnippet: () => void;
}

export function DebugWorkbench({
  snippet,
  isLoading,
  onRequestNewSnippet,
}: DebugWorkbenchProps) {
  return (
    <section
      aria-label="Debugging problem snippet"
      className="border border-slate-200 rounded-xl bg-white overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Terminal className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span className="font-medium text-slate-700 truncate">{snippet.title}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{snippet.language}</span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5 truncate">{snippet.context}</p>
        </div>

        <button
          type="button"
          onClick={onRequestNewSnippet}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Generating...' : 'New Buggy Snippet'}</span>
        </button>
      </div>

      <pre className="p-4 bg-slate-900 text-slate-100 text-xs sm:text-[13px] leading-relaxed overflow-x-auto font-mono">
        <code>{snippet.code}</code>
      </pre>
    </section>
  );
}
