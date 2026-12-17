import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { STRICT_GUARDRAILS } from '../data/coachData';
import { ProjectFact } from '../types/coach';

interface ProjectFactsViewProps {
  facts: ProjectFact[];
  onChangeFacts: (next: ProjectFact[]) => void;
  onResetDefaults: () => void;
}

export function ProjectFactsView({
  facts,
  onChangeFacts,
  onResetDefaults,
}: ProjectFactsViewProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newConstraint, setNewConstraint] = useState('');

  const handleToggle = (id: string) => {
    onChangeFacts(facts.map((f) => (f.id === id ? { ...f, enabled: !f.enabled } : f)));
  };

  const handleDelete = (id: string) => {
    onChangeFacts(facts.filter((f) => f.id !== id));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim()) return;
    const item: ProjectFact = {
      id: `fact-${Date.now()}`,
      title: newTitle.trim(),
      summary: newSummary.trim(),
      constraints: newConstraint.trim(),
      enabled: true,
    };
    onChangeFacts([...facts, item]);
    setNewTitle('');
    setNewSummary('');
    setNewConstraint('');
  };

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 text-balance">
            Verified Project Facts
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            The coach only uses enabled facts below when coaching or writing your spoken answers.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset to defaults</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          {facts.map((fact) => (
            <div
              key={fact.id}
              className={`bg-white border rounded-xl p-5 transition-colors ${
                fact.enabled ? 'border-slate-200' : 'border-slate-200/70 opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={fact.enabled}
                      onChange={() => handleToggle(fact.id)}
                      aria-label={`Include ${fact.title}`}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      {fact.title}
                    </h2>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed pl-7">
                    {fact.summary}
                  </p>
                  {fact.constraints && (
                    <p className="text-xs text-slate-500 pl-7">
                      Constraint: {fact.constraints}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(fact.id)}
                  aria-label={`Remove ${fact.title}`}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Coach Guardrails
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-600">
              {STRICT_GUARDRAILS.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-slate-400 mt-0.5">0{idx + 1}</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          <form
            onSubmit={handleAdd}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <h2 className="font-display text-base font-semibold text-slate-900">
              Add Another Project Fact
            </h2>

            <div className="space-y-1.5">
              <label htmlFor="fact-title" className="block text-xs font-medium text-slate-700">
                Project or experience title
              </label>
              <input
                id="fact-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. FastAPI Rate Limiter"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fact-summary" className="block text-xs font-medium text-slate-700">
                Verified summary (only real facts)
              </label>
              <textarea
                id="fact-summary"
                rows={3}
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="What you built, tools used, and real outcome."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fact-constraint" className="block text-xs font-medium text-slate-700">
                Boundary or caveat (optional)
              </label>
              <input
                id="fact-constraint"
                type="text"
                value={newConstraint}
                onChange={(e) => setNewConstraint(e.target.value)}
                placeholder="e.g. Prototype only, not in production"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={!newTitle.trim() || !newSummary.trim()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-40"
            >
              <Plus className="w-4 h-4" />
              <span>Add verified fact</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
