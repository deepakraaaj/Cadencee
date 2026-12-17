import { Check, Copy, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { CoachingFeedback } from '../types/coach';

interface FeedbackDeckProps {
  feedback: CoachingFeedback | null;
  isAnalyzing: boolean;
  targetSeconds: number;
  isMockMode: boolean;
  mockScores: number[];
  onPracticeAgain: () => void;
}

export function FeedbackDeck({
  feedback,
  isAnalyzing,
  targetSeconds,
  isMockMode,
  mockScores,
  onPracticeAgain,
}: FeedbackDeckProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!feedback?.sayOutLoud) return;
    try {
      await navigator.clipboard.writeText(feedback.sayOutLoud);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked
    }
  };

  const paceLabel =
    feedback?.paceStatus === 'fast'
      ? 'Too fast'
      : feedback?.paceStatus === 'slow'
        ? 'A bit slow'
        : 'Steady pace';

  const paceTone =
    feedback?.paceStatus === 'fast'
      ? 'text-amber-700'
      : feedback?.paceStatus === 'slow'
        ? 'text-amber-700'
        : 'text-emerald-700';

  const clarityLabel =
    feedback?.clarityStatus === 'clear'
      ? 'Clear structure'
      : feedback?.clarityStatus === 'rushed'
        ? 'Sounded rushed'
        : 'Needs clearer structure';

  const averageMockScore =
    mockScores.length > 0
      ? (mockScores.reduce((sum, s) => sum + s, 0) / mockScores.length).toFixed(1)
      : null;

  return (
    <aside
      aria-label="Pacing and clarity notes"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3.5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Pacing and Clarity Notes
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Target window: {targetSeconds}s · Zero-fluff notes · Verified facts only
          </p>
        </div>

        {isMockMode && averageMockScore && (
          <div className="text-right shrink-0">
            <span className="block text-[11px] text-slate-500">Mock Average</span>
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
            Answer out loud or in text. You get direct, no-filler notes after every turn:
          </p>
          <ul className="space-y-2.5 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-slate-400 mt-0.5">01</span>
              <span>Measured WPM speed and duration against your {targetSeconds}s target.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-slate-400 mt-0.5">02</span>
              <span>What you got right first, plus one simple fix.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="font-mono text-xs text-slate-400 mt-0.5">03</span>
              <span>A tighter, natural version you can say out loud immediately.</span>
            </li>
          </ul>
        </div>
      )}

      {!isAnalyzing && feedback && (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3 pb-4 border-b border-slate-100">
            <div>
              <span className="block text-xs text-slate-500">Speed</span>
              <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {feedback.wpm} WPM
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Duration</span>
              <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {feedback.durationSeconds}s
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Pacing</span>
              <span className={`text-sm font-semibold ${paceTone}`}>{paceLabel}</span>
            </div>
          </div>

          {feedback.stressDetected && (
            <div className="px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 leading-relaxed">
              You sounded rushed or tense. Slow down slightly and pause cleanly between points.
            </div>
          )}

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                <span>Pacing note</span>
                <span className="font-medium text-slate-700">{clarityLabel}</span>
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">{feedback.paceNote}</p>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <span className="block text-xs font-medium text-emerald-700 mb-1">
                What you got right
              </span>
              <p className="text-sm text-slate-800 leading-relaxed">{feedback.gotRight}</p>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-600 mb-1">
                Simple fix
              </span>
              <p className="text-sm text-slate-800 leading-relaxed">{feedback.simpleFix}</p>
            </div>

            {feedback.clarityNotes.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {feedback.clarityNotes.map((note, idx) => (
                  <li key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                    <span className="text-slate-400 mt-0.5">-</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            )}

            {feedback.mockScore !== undefined && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">Question score</span>
                <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {feedback.mockScore} / 10
                </span>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xs font-semibold text-slate-900">
                Say this out loud
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={onPracticeAgain}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              {feedback.sayOutLoud}
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}
