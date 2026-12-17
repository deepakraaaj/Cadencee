import { RotateCcw } from 'lucide-react';
import { CoachingFeedback } from '../types/coach';

interface FeedbackDeckProps {
  feedback: CoachingFeedback | null;
  isAnalyzing: boolean;
  isMockMode: boolean;
  mockScores: number[];
  onPracticeAgain: () => void;
}

const UNDERSTANDING_LABEL: Record<CoachingFeedback['understanding'], { text: string; tone: string }> = {
  solid: { text: 'You understand this', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  partial: { text: 'Mostly there', tone: 'bg-amber-50 text-amber-900 border-amber-200' },
  shaky: { text: 'Worth another look', tone: 'bg-slate-100 text-slate-800 border-slate-200' },
};

export function FeedbackDeck({
  feedback,
  isAnalyzing,
  isMockMode,
  mockScores,
  onPracticeAgain,
}: FeedbackDeckProps) {
  const averageMockScore =
    mockScores.length > 0
      ? (mockScores.reduce((sum, s) => sum + s, 0) / mockScores.length).toFixed(1)
      : null;

  const label = feedback ? UNDERSTANDING_LABEL[feedback.understanding] || UNDERSTANDING_LABEL.partial : null;

  return (
    <aside
      aria-label="Understanding notes"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3.5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">Understanding Notes</h2>
          <p className="text-xs text-slate-500 mt-0.5">What you get, what to strengthen, how to present it</p>
        </div>

        {isMockMode && averageMockScore && (
          <div className="text-right shrink-0">
            <span className="block text-[11px] text-slate-500">Round average</span>
            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {averageMockScore} / 10
            </span>
          </div>
        )}
      </div>

      {isAnalyzing && (
        <div className="py-8 flex flex-col gap-3">
          <div className="h-4 w-2/3 bg-slate-100 rounded animate-pulse" />
          <div className="h-3 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-3 w-5/6 bg-slate-100 rounded animate-pulse" />
          <div className="h-20 w-full bg-slate-100 rounded animate-pulse mt-2" />
        </div>
      )}

      {!isAnalyzing && !feedback && (
        <div className="py-6 space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            Answer in your own words, out loud or typed. After each answer you get:
          </p>
          <ul className="space-y-2.5 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-slate-400 mt-0.5">01</span>
              <span>What you clearly understand.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-slate-400 mt-0.5">02</span>
              <span>The one gap worth strengthening, explained simply.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-slate-400 mt-0.5">03</span>
              <span>The key points in the order to present them. A structure, not a script.</span>
            </li>
          </ul>
        </div>
      )}

      {!isAnalyzing && feedback && label && (
        <div className="space-y-4">
          <span className={`inline-block text-xs font-medium px-2.5 py-1 rounded-md border ${label.tone}`}>
            {label.text}
          </span>

          {feedback.stressDetected && (
            <div className="px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 leading-relaxed">
              You sounded a bit tense. That's normal. Take a breath; you know more than you think.
            </div>
          )}

          <div>
            <span className="block text-xs font-medium text-emerald-700 mb-1">What you understand</span>
            <p className="text-sm text-slate-800 leading-relaxed">{feedback.gotRight}</p>
          </div>

          {(feedback.gap || feedback.simpleFix) && (
            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">Worth strengthening</span>
              <p className="text-sm text-slate-800 leading-relaxed">{feedback.gap || feedback.simpleFix}</p>
            </div>
          )}

          {isMockMode && typeof feedback.mockScore === 'number' && feedback.mockScore > 0 && (
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">Question score</span>
              <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {feedback.mockScore} / 10
              </span>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xs font-semibold text-slate-900">Present it like this</h3>
              <button
                type="button"
                onClick={onPracticeAgain}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Try again in your words</span>
              </button>
            </div>
            {feedback.presentBetter?.length ? (
              <ol className="space-y-2 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                {feedback.presentBetter.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-800 leading-relaxed">
                    <span className="font-mono text-xs text-slate-400 mt-0.5">{idx + 1}</span>
                    <span>{point}</span>
                  </li>
                ))}
              </ol>
            ) : (
              feedback.sayOutLoud && (
                <p className="text-sm text-slate-800 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                  {feedback.sayOutLoud}
                </p>
              )
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
