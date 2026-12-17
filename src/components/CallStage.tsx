import { Check, Hand, Mic, MicOff, Phone, PhoneOff, Video, VideoOff, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ListeningMode, PlanTopic } from '../types/coach';

interface CallStageProps {
  topic: PlanTopic;
  currentQuestion: string;
  isLiveConnected: boolean;
  isConnecting: boolean;
  isMuted: boolean;
  coachSpeaking: boolean;
  micLevel: number;
  listeningMode: ListeningMode;
  liveInputPreview: string;
  liveOutputPreview: string;
  statusLabel: string;
  elapsedSeconds: number;
  onToggleLive: () => void;
  onToggleMute: () => void;
  onFinishSpeaking: () => void;
  onInterruptCoach: () => void;
  onHearQuestionAloud: () => void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function ControlButton({
  label,
  onClick,
  disabled,
  tone = 'neutral',
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'neutral' | 'off' | 'danger' | 'go' | 'accent';
  children: React.ReactNode;
}) {
  const tones = {
    neutral: 'bg-white/10 text-white hover:bg-white/20',
    off: 'bg-white text-slate-900 hover:bg-slate-200',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    go: 'bg-emerald-600 text-white hover:bg-emerald-700',
    accent: 'bg-amber-500 text-slate-900 hover:bg-amber-400',
  };
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors disabled:opacity-50 ${tones[tone]}`}
      >
        {children}
      </button>
      <span className="text-[11px] text-slate-300 whitespace-nowrap">{label}</span>
    </div>
  );
}

export function CallStage({
  topic,
  currentQuestion,
  isLiveConnected,
  isConnecting,
  isMuted,
  coachSpeaking,
  micLevel,
  listeningMode,
  liveInputPreview,
  liveOutputPreview,
  statusLabel,
  elapsedSeconds,
  onToggleLive,
  onToggleMute,
  onFinishSpeaking,
  onInterruptCoach,
  onHearQuestionAloud,
}: CallStageProps) {
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [callSeconds, setCallSeconds] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Call duration, like a real call clock.
  useEffect(() => {
    if (!isLiveConnected) {
      setCallSeconds(0);
      return;
    }
    const id = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isLiveConnected]);

  // Camera is a local self-view only; the video is never sent anywhere.
  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  useEffect(() => stopCamera, []);

  const toggleCamera = async () => {
    setCameraError('');
    if (cameraOn) {
      stopCamera();
      setCameraOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setCameraOn(true);
    } catch {
      setCameraError('Camera is blocked or not available. You can still talk without it.');
    }
  };

  useEffect(() => {
    if (cameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOn]);

  const youSpeaking = isLiveConnected && !isMuted && !coachSpeaking && micLevel > 0.02;
  const ringScale = youSpeaking ? 1 + Math.min(0.25, micLevel * 2) : 1;
  const targetRatio = Math.min(100, Math.round((elapsedSeconds / topic.targetSeconds) * 100));
  const isOverTarget = elapsedSeconds > topic.targetSeconds;

  const caption = liveOutputPreview
    ? { who: 'Coach', text: liveOutputPreview }
    : liveInputPreview
      ? { who: 'You', text: liveInputPreview }
      : { who: 'Coach', text: currentQuestion };

  return (
    <section aria-label="Practice call" className="bg-slate-950 rounded-2xl overflow-hidden text-white">
      <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-white/10">
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{topic.title}</p>
          <p className="text-xs text-slate-400 truncate">{statusLabel}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {isLiveConnected && (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 font-mono tabular-nums">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
              {formatSeconds(callSeconds)}
            </span>
          )}
          <span
            className={`text-xs font-mono tabular-nums px-2 py-1 rounded-md ${
              isOverTarget ? 'bg-amber-500/20 text-amber-300' : 'bg-white/10 text-slate-200'
            }`}
            title="Your answer time against the target"
          >
            Answer {formatSeconds(elapsedSeconds)} / {formatSeconds(topic.targetSeconds)}
          </span>
        </div>
      </div>

      <div className="h-1 bg-white/5">
        <div
          className={`h-full transition-all duration-300 ${isOverTarget ? 'bg-amber-400' : 'bg-blue-500'}`}
          style={{ width: `${targetRatio}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4">
        <div
          className={`relative aspect-video rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center transition-shadow ${
            coachSpeaking ? 'ring-2 ring-emerald-400' : 'ring-1 ring-white/10'
          }`}
        >
          <div className="relative flex items-center justify-center">
            {coachSpeaking && (
              <span className="absolute w-28 h-28 rounded-full bg-emerald-400/20 animate-ping" aria-hidden="true" />
            )}
            <span className="relative w-20 h-20 rounded-full bg-emerald-700 flex items-center justify-center text-2xl font-semibold">
              SC
            </span>
          </div>
          <span className="absolute left-3 bottom-3 text-xs bg-black/50 px-2 py-1 rounded-md">
            Senior Coach{coachSpeaking ? ' · speaking' : ''}
          </span>
        </div>

        <div
          className={`relative aspect-video rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 overflow-hidden flex items-center justify-center ${
            youSpeaking ? 'ring-2 ring-blue-400' : 'ring-1 ring-white/10'
          }`}
        >
          {cameraOn ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover -scale-x-100"
            />
          ) : (
            <span
              className="w-20 h-20 rounded-full bg-blue-700 flex items-center justify-center text-xl font-semibold transition-transform duration-75"
              style={{ transform: `scale(${ringScale})` }}
            >
              You
            </span>
          )}
          <span className="absolute left-3 bottom-3 inline-flex items-center gap-1.5 text-xs bg-black/50 px-2 py-1 rounded-md">
            {isMuted && <MicOff className="w-3 h-3 text-red-400" />}
            You
          </span>
        </div>
      </div>

      <div className="px-5 pb-4" aria-live="polite">
        <p className="text-[15px] leading-relaxed text-slate-100 bg-white/5 rounded-xl px-4 py-3">
          <span className={`font-semibold ${caption.who === 'You' ? 'text-blue-300' : 'text-emerald-300'}`}>
            {caption.who}:
          </span>{' '}
          {caption.text}
        </p>
        {cameraError && <p className="text-xs text-amber-300 mt-2">{cameraError}</p>}
        {!isLiveConnected && !isConnecting && (
          <p className="text-xs text-slate-400 mt-2">
            Join the call to talk out loud. You can also type below. Your camera stays on your screen only.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-start justify-center gap-4 px-4 py-4 border-t border-white/10 bg-black/30">
        {isLiveConnected && (
          <ControlButton label={isMuted ? 'Unmute' : 'Mute'} onClick={onToggleMute} tone={isMuted ? 'off' : 'neutral'}>
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </ControlButton>
        )}

        <ControlButton
          label={cameraOn ? 'Camera off' : 'Camera on'}
          onClick={toggleCamera}
          tone={cameraOn ? 'neutral' : 'off'}
        >
          {cameraOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </ControlButton>

        {isLiveConnected && coachSpeaking && (
          <ControlButton label="Cut in" onClick={onInterruptCoach} tone="accent">
            <Hand className="w-5 h-5" />
          </ControlButton>
        )}

        {isLiveConnected && !coachSpeaking && (listeningMode === 'manual' || liveInputPreview.trim().length > 0) && (
          <ControlButton label="I'm done" onClick={onFinishSpeaking} tone="go">
            <Check className="w-5 h-5" />
          </ControlButton>
        )}

        {isLiveConnected && (
          <ControlButton label="Repeat question" onClick={onHearQuestionAloud}>
            <Volume2 className="w-5 h-5" />
          </ControlButton>
        )}

        <ControlButton
          label={isConnecting ? 'Connecting' : isLiveConnected ? 'Leave' : 'Join call'}
          onClick={onToggleLive}
          disabled={isConnecting}
          tone={isLiveConnected ? 'danger' : 'go'}
        >
          {isLiveConnected ? <PhoneOff className="w-5 h-5" /> : <Phone className="w-5 h-5" />}
        </ControlButton>
      </div>
    </section>
  );
}
