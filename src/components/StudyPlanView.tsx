import { ArrowRight, Check } from 'lucide-react';
import { PLAN_DAYS, PLAN_TOPICS } from '../data/coachData';
import { PlanTopic } from '../types/coach';

interface StudyPlanViewProps {
  completedTopicIds: string[];
  activeTopicId: string;
  onToggleComplete: (topicId: string) => void;
  onStartTopic: (topic: PlanTopic) => void;
}

export function StudyPlanView({
  completedTopicIds,
  activeTopicId,
  onToggleComplete,
  onStartTopic,
}: StudyPlanViewProps) {
  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 text-balance">
            Three-Day Interview Prep Plan
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Structured around Python, APIs, SQL, AWS (S3, Lambda, SQS), Docker, Linux, and debugging.
          </p>
        </div>
        <div className="text-sm text-slate-600 font-mono tabular-nums shrink-0">
          {completedTopicIds.length} / {PLAN_TOPICS.length} completed
        </div>
      </div>

      <div className="space-y-8">
        {PLAN_DAYS.map((day, dayIndex) => {
          const topics = PLAN_TOPICS.filter((t) => t.dayId === day.id);
          return (
            <section key={day.id} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  0{dayIndex + 1}. {day.label}
                </h2>
                <p className="text-sm text-slate-500">{day.summary}</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {topics.map((topic) => {
                  const isDone = completedTopicIds.includes(topic.id);
                  const isCurrent = activeTopicId === topic.id;
                  return (
                    <div
                      key={topic.id}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => onToggleComplete(topic.id)}
                          aria-label={isDone ? `Mark ${topic.title} incomplete` : `Mark ${topic.title} complete`}
                          className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            isDone
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 bg-white hover:border-slate-400'
                          }`}
                        >
                          {isDone && <Check className="w-3.5 h-3.5" />}
                        </button>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm">
                            <span className={`font-semibold ${isDone ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                              {topic.title}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="font-mono text-xs text-slate-500 tabular-nums">
                              {topic.targetSeconds}s target
                            </span>
                            {isCurrent && (
                              <>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="text-xs font-medium text-blue-700">Active</span>
                              </>
                            )}
                          </div>
                          <p className="text-sm text-slate-600 mt-0.5">{topic.subtitle}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onStartTopic(topic)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                      >
                        <span>Practice now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
