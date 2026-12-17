import { Check, Copy, X } from 'lucide-react';
import { useState } from 'react';
import { SharedItem } from '../types/coach';

const KIND_LABEL: Record<SharedItem['kind'], string> = {
  code: 'Code',
  logic: 'Logic',
  explanation: 'Explanation',
};

export function SharedPanel({ item, onClose }: { item: SharedItem; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(item.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked
    }
  };

  const steps = item.kind === 'logic' ? item.content.split('\n').map((s) => s.trim()).filter(Boolean) : [];

  return (
    <section aria-label="Shared on screen" className="border border-slate-200 rounded-xl bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
        <div className="min-w-0 flex items-center gap-2 text-xs">
          <span className="font-medium text-blue-700">Shared on screen</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-medium text-slate-800 truncate">{item.title}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="text-slate-500">
            {KIND_LABEL[item.kind]}
            {item.kind === 'code' && item.language ? ` (${item.language})` : ''}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button type="button" onClick={onClose} aria-label="Close shared item" className="text-slate-500 hover:text-slate-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {item.kind === 'code' && (
        <pre className="p-4 bg-slate-900 text-slate-100 text-xs sm:text-[13px] leading-relaxed overflow-x-auto font-mono">
          <code>{item.content}</code>
        </pre>
      )}

      {item.kind === 'logic' && (
        <ol className="p-4 space-y-2">
          {steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-slate-800 leading-relaxed">
              <span className="font-mono text-xs text-slate-400 mt-0.5 w-4 shrink-0">{i + 1}</span>
              <span>{step.replace(/^\d+[.)]\s*/, '')}</span>
            </li>
          ))}
        </ol>
      )}

      {item.kind === 'explanation' && (
        <div className="p-4 space-y-3">
          {item.content
            .split(/\n{2,}/)
            .map((para) => para.trim())
            .filter(Boolean)
            .map((para, i) => (
              <p key={i} className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                {para}
              </p>
            ))}
        </div>
      )}
    </section>
  );
}
