import {
  Bug,
  HelpCircle,
  HeartHandshake,
  Lightbulb,
  ListChecks,
  MessageCircleQuestion,
  Send,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CallStage } from './CallStage';
import { DebugWorkbench } from './DebugWorkbench';
import { RichText } from './RichText';
import { SharedPanel } from './SharedPanel';
import { FeedbackDeck } from './FeedbackDeck';
import { PLAN_TRACKS, PLAN_TOPICS } from '../data/coachData';
import type { Notice } from '../App';
import {
  ChatTurn,
  CoachAction,
  CoachingFeedback,
  DebugSnippet,
  ListeningMode,
  TrackId,
  PlanTopic,
  RevisitItem,
  RoleProfile,
  SharedItem,
  VoiceName,
} from '../types/coach';

interface PracticeStageProps {
  roles: RoleProfile[];
  selectedRole: RoleProfile;
  onSelectRole: (roleId: string) => void;
  customRoleTitle: string;
  customRoleFocus: string;
  onChangeCustomRole: (title: string, focus: string) => void;
  selectedTrack: TrackId;
  onSelectTrack: (trackId: TrackId) => void;
  selectedTopic: PlanTopic;
  onSelectTopic: (topic: PlanTopic) => void;
  voiceName: VoiceName;
  onChangeVoice: (voice: VoiceName) => void;
  listeningMode: ListeningMode;
  onChangeListeningMode: (mode: ListeningMode) => void;
  gentleMode: boolean;
  onToggleGentleMode: () => void;
  isLiveConnected: boolean;
  isConnecting: boolean;
  isMuted: boolean;
  onToggleLive: () => void;
  onToggleMute: () => void;
  onFinishSpeaking: () => void;
  onInterruptCoach: () => void;
  micLevel: number;
  coachSpeaking: boolean;
  liveInputPreview: string;
  liveOutputPreview: string;
  listeningHint: string;
  notices: Notice[];
  onDismissNotice: (id: string) => void;
  shared: SharedItem | null;
  onCloseShared: () => void;
  revisit: RevisitItem[];
  onRemoveRevisit: (id: string) => void;
  turns: ChatTurn[];
  latestFeedback: CoachingFeedback | null;
  isAnalyzing: boolean;
  isSendingTurn: boolean;
  debugSnippet: DebugSnippet | null;
  isGeneratingProblem: boolean;
  mockScores: number[];
  errorMessage: string | null;
  onDismissError: () => void;
  onSendTypedAnswer: (text: string) => void;
  onQuickAction: (action: CoachAction, doubtText?: string) => void;
  onRequestNewSnippet: () => void;
  onPracticeAgain: () => void;
  onHearQuestionAloud: () => void;
}

export function PracticeStage({
  roles,
  selectedRole,
  onSelectRole,
  customRoleTitle,
  customRoleFocus,
  onChangeCustomRole,
  selectedTrack,
  onSelectTrack,
  selectedTopic,
  onSelectTopic,
  voiceName,
  onChangeVoice,
  listeningMode,
  onChangeListeningMode,
  gentleMode,
  onToggleGentleMode,
  isLiveConnected,
  isConnecting,
  isMuted,
  onToggleLive,
  onToggleMute,
  onFinishSpeaking,
  onInterruptCoach,
  micLevel,
  coachSpeaking,
  liveInputPreview,
  liveOutputPreview,
  listeningHint,
  notices,
  onDismissNotice,
  shared,
  onCloseShared,
  revisit,
  onRemoveRevisit,
  turns,
  latestFeedback,
  isAnalyzing,
  isSendingTurn,
  debugSnippet,
  isGeneratingProblem,
  mockScores,
  errorMessage,
  onDismissError,
  onSendTypedAnswer,
  onQuickAction,
  onRequestNewSnippet,
  onPracticeAgain,
  onHearQuestionAloud,
}: PracticeStageProps) {
  const [draftText, setDraftText] = useState('');
  const [inputMode, setInputMode] = useState<'answer' | 'doubt'>('answer');
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [turns.length, liveInputPreview, liveOutputPreview]);

  const trackTopics = PLAN_TOPICS.filter((t) => t.trackId === selectedTrack);
  const currentQuestion =
    [...turns].reverse().find((t) => t.role === 'coach')?.text || selectedTopic.starterPrompt;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim() || isSendingTurn) return;
    if (inputMode === 'doubt') {
      onQuickAction('doubt', draftText.trim());
    } else {
      onSendTypedAnswer(draftText.trim());
    }
    setDraftText('');
  };

  const voiceStateLabel = isConnecting
    ? 'Connecting voice...'
    : !isLiveConnected
      ? 'Voice idle · Direct mode'
      : isMuted
        ? 'Mic muted'
        : coachSpeaking
          ? 'Coach speaking'
          : listeningHint || 'Listening...';

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <section
        aria-label="Practice setup toolbar"
        className="bg-white border border-slate-200 rounded-xl p-4 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="role-select" className="text-xs font-medium text-slate-500">
              Target role
            </label>
            <select
              id="role-select"
              value={selectedRole.id}
              onChange={(e) => onSelectRole(e.target.value)}
              className="px-3 py-1.5 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.shortLabel} ({r.experience})
                </option>
              ))}
            </select>

            <span aria-hidden="true" className="hidden sm:inline text-slate-300">
              ·
            </span>

            <span className="text-xs text-slate-500 truncate max-w-[440px]">
              {selectedRole.focusAreas.join(' · ')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
              <button
                type="button"
                disabled={isLiveConnected}
                onClick={() => onChangeListeningMode('human')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
                  listeningMode === 'human'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Human listening
              </button>
              <button
                type="button"
                disabled={isLiveConnected}
                onClick={() => onChangeListeningMode('manual')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
                  listeningMode === 'manual'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Manual (Done btn)
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="voice-select" className="text-xs font-medium text-slate-500">
                Voice
              </label>
              <select
                id="voice-select"
                value={voiceName}
                onChange={(e) => onChangeVoice(e.target.value as VoiceName)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Charon">Charon (Steady)</option>
                <option value="Fenrir">Fenrir (Direct)</option>
                <option value="Puck">Puck (Warm)</option>
                <option value="Zephyr">Zephyr (Crisp)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={onToggleGentleMode}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                gentleMode
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>{gentleMode ? 'Gentle pace on' : 'Feeling tired? Go easier'}</span>
            </button>
          </div>
        </div>

        {selectedRole.id === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
            <div>
              <label htmlFor="custom-role-title" className="block text-xs text-slate-500 mb-1">
                Custom role title
              </label>
              <input
                id="custom-role-title"
                type="text"
                value={customRoleTitle}
                onChange={(e) => onChangeCustomRole(e.target.value, customRoleFocus)}
                placeholder="e.g. Junior Backend Engineer"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label htmlFor="custom-role-focus" className="block text-xs text-slate-500 mb-1">
                Comma-separated skills tested
              </label>
              <input
                id="custom-role-focus"
                type="text"
                value={customRoleFocus}
                onChange={(e) => onChangeCustomRole(customRoleTitle, e.target.value)}
                placeholder="e.g. Python, FastAPI, Postgres, Docker"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {PLAN_TRACKS.map((track) => {
              const active = selectedTrack === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectTrack(track.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {track.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {trackTopics.map((topic) => {
              const active = selectedTopic.id === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => onSelectTopic(topic)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-50 border-blue-200 text-blue-800'
                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {topic.title}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-900 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-sm"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onDismissError}
            className="text-xs font-medium underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <CallStage
            topic={selectedTopic}
            currentQuestion={currentQuestion}
            isLiveConnected={isLiveConnected}
            isConnecting={isConnecting}
            isMuted={isMuted}
            coachSpeaking={coachSpeaking}
            micLevel={micLevel}
            listeningMode={listeningMode}
            liveInputPreview={liveInputPreview}
            liveOutputPreview={liveOutputPreview}
            statusLabel={voiceStateLabel}
            onToggleLive={onToggleLive}
            onToggleMute={onToggleMute}
            onFinishSpeaking={onFinishSpeaking}
            onInterruptCoach={onInterruptCoach}
            onHearQuestionAloud={onHearQuestionAloud}
          />

          {shared && <SharedPanel item={shared} onClose={onCloseShared} />}

          {notices.length > 0 && (
            <div aria-live="polite" className="space-y-2">
              {notices.map((n) => (
                <div
                  key={n.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-900"
                >
                  <span>{n.text}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    {n.undo && (
                      <button
                        type="button"
                        onClick={() => {
                          n.undo?.();
                          onDismissNotice(n.id);
                        }}
                        className="text-xs font-medium underline"
                      >
                        Undo
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDismissNotice(n.id)}
                      aria-label="Dismiss"
                      className="text-blue-700 hover:text-blue-900"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {debugSnippet && (
            <DebugWorkbench
              snippet={debugSnippet}
              isLoading={isGeneratingProblem}
              onRequestNewSnippet={onRequestNewSnippet}
            />
          )}

          <section
            aria-label="Coaching conversation"
            className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
          >
            <div className="p-5 space-y-4 max-h-[420px] overflow-y-auto divide-y divide-slate-100">
              {turns.map((turn, index) => (
                <div
                  key={turn.id}
                  className={index === 0 ? 'space-y-1.5' : 'pt-4 space-y-1.5'}
                >
                  <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                    <span className="font-semibold text-slate-900">
                      {turn.role === 'coach' ? 'Senior Coach' : 'You'}
                    </span>
                    <span>{turn.source === 'voice' ? 'Voice' : 'Text'}</span>
                  </div>
                  <RichText text={turn.text} />
                  {turn.sources && turn.sources.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] text-slate-500">Checked against:</span>
                      {turn.sources.map((s) => (
                        <a
                          key={s.url}
                          href={s.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="text-[11px] text-blue-700 bg-blue-50 border border-blue-100 rounded px-1.5 py-0.5 hover:underline max-w-[220px] truncate"
                        >
                          {s.title || new URL(s.url).hostname}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {isSendingTurn && (
                <div className="pt-4 text-xs text-slate-500 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Coach is thinking...</span>
                </div>
              )}

              <div ref={feedEndRef} />
            </div>

            <div className="border-t border-slate-200 bg-slate-50 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isSendingTurn}
                  onClick={() => onQuickAction('hint')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Small hint</span>
                </button>
                <button
                  type="button"
                  disabled={isSendingTurn}
                  onClick={() => onQuickAction('model-answer')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Show a model answer</span>
                </button>
                <button
                  type="button"
                  disabled={isSendingTurn}
                  onClick={() => onQuickAction('model-question')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  <span>Likely questions</span>
                </button>
                <button
                  type="button"
                  disabled={isSendingTurn}
                  onClick={() => onQuickAction('next')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>Next question</span>
                </button>
                <button
                  type="button"
                  disabled={isSendingTurn || isGeneratingProblem}
                  onClick={() => onQuickAction('debug')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Bug className="w-3.5 h-3.5" />
                  <span>New code problem</span>
                </button>
                <button
                  type="button"
                  disabled={isSendingTurn}
                  onClick={() => onQuickAction('easier')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <HeartHandshake className="w-3.5 h-3.5" />
                  <span>Go easier</span>
                </button>
              </div>

              <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg" role="tablist" aria-label="What are you typing?">
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'answer'}
                  onClick={() => setInputMode('answer')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    inputMode === 'answer' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  My answer
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMode === 'doubt'}
                  onClick={() => setInputMode('doubt')}
                  className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    inputMode === 'doubt' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <MessageCircleQuestion className="w-3.5 h-3.5" />
                  Ask a doubt
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  aria-label={inputMode === 'doubt' ? 'Your doubt' : 'Your answer'}
                  placeholder={
                    inputMode === 'doubt'
                      ? 'Ask anything: "What is a DLQ?", "Why Redis over a dict?", "Explain the GIL simply"'
                      : 'Type your answer here, or just talk on the call'
                  }
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={!draftText.trim() || isSendingTurn}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 min-h-[42px]"
                >
                  <Send className="w-4 h-4" />
                  <span>{inputMode === 'doubt' ? 'Ask' : 'Send'}</span>
                </button>
              </form>
              {inputMode === 'doubt' && (
                <p className="text-xs text-slate-500">
                  Doubts are never scored. On the call you can also just ask out loud.
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
          {revisit.length > 0 && (
            <section aria-label="Revisit list" className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">Revisit</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Things you found tricky or asked about. The coach brings them back.
                </p>
              </div>
              <ul className="divide-y divide-slate-100">
                {revisit.slice(0, 6).map((r) => (
                  <li key={r.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">{r.concept}</p>
                      {r.note && <p className="text-xs text-slate-500 mt-0.5">{r.note}</p>}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        disabled={isSendingTurn}
                        onClick={() =>
                          onQuickAction('doubt', `Can we go over "${r.concept}" again? Explain it simply, then check I understand.`)
                        }
                        className="text-xs font-medium text-blue-700 hover:underline disabled:opacity-50"
                      >
                        Go over it
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveRevisit(r.id)}
                        className="text-xs font-medium text-slate-500 hover:text-slate-900"
                      >
                        Got it
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <FeedbackDeck
            feedback={latestFeedback}
            isAnalyzing={isAnalyzing}
            isMockMode={selectedTopic.mode === 'mock'}
            mockScores={mockScores}
            onPracticeAgain={onPracticeAgain}
          />
        </div>
      </div>
    </div>
  );
}
