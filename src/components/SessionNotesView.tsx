import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CoachingFeedback } from '../types/coach';

interface SessionNotesViewProps {
  notes: CoachingFeedback[];
  onClearNotes: () => void;
}

export function SessionNotesView({ notes, onClearNotes }: SessionNotesViewProps) {
  const [search, setSearch] = useState('');

  const filtered = notes.filter((n) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      n.questionAsked.toLowerCase().includes(q) ||
      n.userAnswer.toLowerCase().includes(q) ||
      (n.gap || n.simpleFix || '').toLowerCase().includes(q) ||
      n.roleTitle.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 text-balance">
            Saved Session Notes
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            What you understood, what to strengthen, and how to present it, from every practice answer.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter notes..."
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          {notes.length > 0 && (
            <button
              type="button"
              onClick={onClearNotes}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-slate-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear all</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900">
            {notes.length === 0 ? 'No practice notes saved yet.' : 'No notes match your search.'}
          </p>
          <p className="text-sm text-slate-500">
            Answer a question on the call or in text, and your notes will show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-800">{item.roleTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {new Date(item.timestamp).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {item.mockScore !== undefined && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        Score {item.mockScore}/10
                      </span>
                    </>
                  )}
                </div>

              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2.5">
                  <div>
                    <span className="text-xs font-medium text-slate-500">Question</span>
                    <p className="text-sm font-medium text-slate-900 mt-0.5">{item.questionAsked}</p>
                  </div>
                  <div>
                    <span className="text-xs font-medium text-slate-500">Your answer</span>
                    <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">{item.userAnswer}</p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <span className="text-xs font-medium text-emerald-700">What you understood</span>
                    <p className="text-sm text-slate-800 mt-0.5">{item.gotRight}</p>
                  </div>
                  {(item.gap || item.simpleFix) && (
                    <div>
                      <span className="text-xs font-medium text-slate-600">Worth strengthening</span>
                      <p className="text-sm text-slate-800 mt-0.5">{item.gap || item.simpleFix}</p>
                    </div>
                  )}
                  {item.presentBetter?.length ? (
                    <div className="pt-1">
                      <span className="text-xs font-medium text-slate-900">Present it like this</span>
                      <ol className="mt-1 space-y-1 bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm text-slate-800 list-decimal list-inside">
                        {item.presentBetter.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ol>
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
