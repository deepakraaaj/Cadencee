import {
  Bug,
  Check,
  Hand,
  HelpCircle,
  HeartHandshake,
  Mic,
  MicOff,
  Send,
  SkipForward,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DebugWorkbench } from './DebugWorkbench';
import { FeedbackDeck } from './FeedbackDeck';
import { PLAN_TRACKS, PLAN_TOPICS } from '../data/coachData';
import {
  ChatTurn,
  CoachingFeedback,
  DebugSnippet,
  ListeningMode,
  TrackId,
  PlanTopic,
  RoleProfile,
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
  elapsedSeconds: number;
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
  onQuickAction: (action: 'hint' | 'next' | 'easier' | 'debug') => void;
  onRequestNewSnippet: () => void;
  onPracticeAgain: () => void;
  onHearQuestionAloud: () => void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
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
  elapsedSeconds,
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
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [turns.length, liveInputPreview, liveOutputPreview]);

  const trackTopics = PLAN_TOPICS.filter((t) => t.trackId === selectedTrack);
  const targetRatio = Math.min(100, Math.round((elapsedSeconds / selectedTopic.targetSeconds) * 100));
  const isOverTarget = elapsedSeconds > selectedTopic.targetSeconds;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim() || isSendingTurn) return;
    onSendTypedAnswer(draftText.trim());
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

  const waveBars = [0.35, 0.65, 0.95, 0.7, 1, 0.8, 0.55, 0.85, 0.6, 0.4];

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
          <section
            aria-label="Live voice studio"
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-900">{selectedTopic.title}</span>
                  <span aria-hidden="true">·</span>
                  <span>{voiceStateLabel}</span>
                </div>
                <p className="text-xs text-slate-500">{selectedTopic.subtitle}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <span className="block text-[11px] text-slate-500">Answer timer</span>
                  <span
                    className={`font-mono text-base font-semibold tabular-nums ${
                      isOverTarget ? 'text-amber-700' : 'text-slate-900'
                    }`}
                  >
                    {formatSeconds(elapsedSeconds)} / {formatSeconds(selectedTopic.targetSeconds)}
                  </span>
                </div>
              </div>
            </div>

            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  isOverTarget ? 'bg-amber-500' : 'bg-blue-600'
                }`}
                style={{ width: `${targetRatio}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isConnecting}
                  onClick={onToggleLive}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                    isLiveConnected
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60'
                  }`}
                >
                  {isLiveConnected ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>
                    {isConnecting
                      ? 'Connecting...'
                      : isLiveConnected
                        ? 'Stop Voice'
                        : 'Answer Out Loud'}
                  </span>
                </button>

                {isLiveConnected && (
                  <>
                    {coachSpeaking && (
                      <button
                        type="button"
                        onClick={onInterruptCoach}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                      >
                        <Hand className="w-3.5 h-3.5" />
                        <span>Interrupt</span>
                      </button>
                    )}

                    {!coachSpeaking && (listeningMode === 'manual' || liveInputPreview.trim().length > 0) && (
                      <button
                        type="button"
                        onClick={onFinishSpeaking}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Done Speaking</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onToggleMute}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                        isMuted
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      <span>{isMuted ? 'Unmute mic' : 'Mute mic'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onHearQuestionAloud}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Hear question</span>
                    </button>
                  </>
                )}
              </div>

              <div
                aria-hidden="true"
                className="flex items-center gap-1 h-7 px-2.5 bg-slate-50 border border-slate-200 rounded-lg"
              >
                {waveBars.map((weight, i) => {
                  const activeHeight =
                    isLiveConnected && !isMuted
                      ? Math.max(4, Math.min(20, Math.round(micLevel * 120 * weight)))
                      : 4;
                  return (
                    <span
                      key={i}
                      className={`w-1 rounded-full transition-all duration-75 ${
                        coachSpeaking
                          ? 'bg-emerald-600'
                          : isLiveConnected && !isMuted
                            ? 'bg-blue-600'
                            : 'bg-slate-300'
                      }`}
                      style={{ height: `${coachSpeaking ? 8 + ((i * 5) % 10) : activeHeight}px` }}
                    />
                  );
                })}
              </div>
            </div>

            {(liveInputPreview || liveOutputPreview) && (
              <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                {liveInputPreview && (
                  <p className="text-slate-700">
                    <span className="font-semibold text-blue-700">You (live): </span>
                    {liveInputPreview}
                  </p>
                )}
                {liveOutputPreview && (
                  <p className="text-slate-700">
                    <span className="font-semibold text-slate-900">Coach (speaking): </span>
                    {liveOutputPreview}
                  </p>
                )}
              </div>
            )}
          </section>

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
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span>{turn.source === 'voice' ? 'Voice' : 'Text'}</span>
                      {turn.wpm && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{turn.wpm} WPM</span>
                        </>
                      )}
                      {turn.durationSeconds && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{turn.durationSeconds}s</span>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-[15px] text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {turn.text}
                  </p>
                </div>
              ))}

              {isSendingTurn && (
                <div className="pt-4 text-xs text-slate-500 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Reviewing your answer...</span>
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
                  <span>Show debugging problem</span>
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

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="Or type your answer / follow-up here..."
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={!draftText.trim() || isSendingTurn}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 min-h-[42px]"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </section>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <FeedbackDeck
            feedback={latestFeedback}
            isAnalyzing={isAnalyzing}
            targetSeconds={selectedTopic.targetSeconds}
            isMockMode={selectedTopic.mode === 'mock'}
            mockScores={mockScores}
            onPracticeAgain={onPracticeAgain}
          />
        </div>
      </div>
    </div>
  );
}
