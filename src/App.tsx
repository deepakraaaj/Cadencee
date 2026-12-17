import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header';
import { PracticeStage } from './components/PracticeStage';
import { ProjectFactsView } from './components/ProjectFactsView';
import { SessionNotesView } from './components/SessionNotesView';
import { StudyPlanView } from './components/StudyPlanView';
import {
  DEFAULT_PROJECT_FACTS,
  DEFAULT_ROLES,
  INITIAL_DEBUG_SNIPPETS,
  OPEN_TOPIC,
  PLAN_TOPICS,
} from './data/coachData';
import {
  ChatTurn,
  CoachingFeedback,
  DebugSnippet,
  ListeningMode,
  NavSection,
  TrackId,
  CoachAction,
  PlanTopic,
  ProjectFact,
  RevisitItem,
  SharedItem,
  SourceLink,
  UiAction,
  VoiceName,
} from './types/coach';
import { downsampleTo16k, float32ToPcm16Base64, Pcm24kPlayer } from './utils/audio';
import { retrieveKnowledge } from './utils/knowledge';

const TOPIC_REFS = PLAN_TOPICS.map((t) => ({ id: t.id, title: t.title }));

export interface Notice {
  id: string;
  text: string;
  undo?: () => void;
}

const STORAGE_KEYS = {
  facts: 'cadence_coach_facts_v1',
  notes: 'cadence_coach_notes_v1',
  completedTopics: 'cadence_coach_completed_v1',
  revisit: 'cadence_coach_revisit_v1',
  roleId: 'cadence_coach_role_v1',
  customRoleTitle: 'cadence_coach_custom_role_title_v1',
  customRoleFocus: 'cadence_coach_custom_role_focus_v1',
};

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('practice');

  const [selectedRoleId, setSelectedRoleId] = useState<string>(() =>
    readJsonStorage(STORAGE_KEYS.roleId, DEFAULT_ROLES[0].id)
  );
  const [customRoleTitle, setCustomRoleTitle] = useState<string>(() =>
    readJsonStorage(STORAGE_KEYS.customRoleTitle, 'Backend Software Engineer')
  );
  const [customRoleFocus, setCustomRoleFocus] = useState<string>(() =>
    readJsonStorage(STORAGE_KEYS.customRoleFocus, 'Python, FastAPI, SQL, Docker, AWS')
  );

  const [facts, setFacts] = useState<ProjectFact[]>(() =>
    readJsonStorage(STORAGE_KEYS.facts, DEFAULT_PROJECT_FACTS)
  );
  const [savedNotes, setSavedNotes] = useState<CoachingFeedback[]>(() =>
    readJsonStorage(STORAGE_KEYS.notes, [])
  );
  const [completedTopicIds, setCompletedTopicIds] = useState<string[]>(() =>
    readJsonStorage(STORAGE_KEYS.completedTopics, [])
  );
  const [revisit, setRevisit] = useState<RevisitItem[]>(() =>
    readJsonStorage(STORAGE_KEYS.revisit, [])
  );
  const [notices, setNotices] = useState<Notice[]>([]);
  const [shared, setShared] = useState<SharedItem | null>(null);

  const [selectedTrack, setSelectedTrack] = useState<TrackId>(OPEN_TOPIC.trackId);
  const [selectedTopic, setSelectedTopic] = useState<PlanTopic>(OPEN_TOPIC);
  const [voiceName, setVoiceName] = useState<VoiceName>('Charon');
  const [listeningMode, setListeningMode] = useState<ListeningMode>('human');
  const [gentleMode, setGentleMode] = useState(false);

  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 'welcome-intro',
      role: 'coach',
      text: OPEN_TOPIC.starterPrompt,
      timestamp: Date.now(),
      source: 'text',
    },
  ]);

  const [latestFeedback, setLatestFeedback] = useState<CoachingFeedback | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSendingTurn, setIsSendingTurn] = useState(false);
  const [isGeneratingProblem, setIsGeneratingProblem] = useState(false);
  const [debugSnippet, setDebugSnippet] = useState<DebugSnippet | null>(null);
  const [mockScores, setMockScores] = useState<number[]>([]);
  const [mockQuestionIndex, setMockQuestionIndex] = useState(1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [coachSpeaking, setCoachSpeaking] = useState(false);
  const [liveInputPreview, setLiveInputPreview] = useState('');
  const [liveOutputPreview, setLiveOutputPreview] = useState('');
  const [listeningHint, setListeningHint] = useState('');

  const selectedRole = useMemo(() => {
    const found = DEFAULT_ROLES.find((r) => r.id === selectedRoleId) || DEFAULT_ROLES[0];
    if (found.id === 'custom') {
      return {
        ...found,
        title: customRoleTitle.trim() || 'Custom Engineering Role',
        shortLabel: customRoleTitle.trim() || 'Custom Role',
        focusAreas: customRoleFocus
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
    }
    return found;
  }, [selectedRoleId, customRoleTitle, customRoleFocus]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const playerRef = useRef<Pcm24kPlayer | null>(null);
  const isMutedRef = useRef(false);
  const liveInputBufferRef = useRef('');
  const liveOutputBufferRef = useRef('');
  const answerStartMsRef = useRef<number | null>(null);
  const timerActiveRef = useRef(false);
  const lastVoiceActivityMsRef = useRef(0);
  const turnEpochRef = useRef(0);
  const turnCheckInFlightRef = useRef(false);
  const lastTurnCheckAtMsRef = useRef(0);
  const awaitingCoachReplyRef = useRef(false);
  const turnCompleteReceivedRef = useRef(true);

  const roleRef = useRef(selectedRole);
  const topicRef = useRef(selectedTopic);
  const factsRef = useRef(facts);
  const gentleModeRef = useRef(gentleMode);
  const listeningModeRef = useRef(listeningMode);
  const turnsRef = useRef(turns);
  const mockIndexRef = useRef(mockQuestionIndex);
  const revisitRef = useRef(revisit);
  const pendingSourcesRef = useRef<SourceLink[]>([]);
  const uiActionHandlerRef = useRef<(action: UiAction) => void>(() => {});
  const addRevisitRef = useRef<(concept: string, note: string, fromDoubt?: boolean) => void>(() => {});

  useEffect(() => {
    roleRef.current = selectedRole;
  }, [selectedRole]);
  useEffect(() => {
    topicRef.current = selectedTopic;
  }, [selectedTopic]);
  useEffect(() => {
    factsRef.current = facts;
  }, [facts]);
  useEffect(() => {
    gentleModeRef.current = gentleMode;
  }, [gentleMode]);
  useEffect(() => {
    listeningModeRef.current = listeningMode;
  }, [listeningMode]);
  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);
  useEffect(() => {
    mockIndexRef.current = mockQuestionIndex;
  }, [mockQuestionIndex]);
  useEffect(() => {
    revisitRef.current = revisit;
    localStorage.setItem(STORAGE_KEYS.revisit, JSON.stringify(revisit));
  }, [revisit]);

  useEffect(() => {
    if (isLiveConnected && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'context',
          role: selectedRole,
          topic: selectedTopic,
          facts,
          gentleMode,
          mockQuestionIndex,
          topics: TOPIC_REFS,
          revisit,
        })
      );
    }
  }, [isLiveConnected, selectedRole, selectedTopic, facts, gentleMode, mockQuestionIndex, revisit]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.facts, JSON.stringify(facts));
  }, [facts]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(savedNotes));
  }, [savedNotes]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.completedTopics, JSON.stringify(completedTopicIds));
  }, [completedTopicIds]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.roleId, JSON.stringify(selectedRoleId));
  }, [selectedRoleId]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.customRoleTitle, JSON.stringify(customRoleTitle));
    localStorage.setItem(STORAGE_KEYS.customRoleFocus, JSON.stringify(customRoleFocus));
  }, [customRoleTitle, customRoleFocus]);

  // Human-like semantic turn-taking detector
  useEffect(() => {
    if (!isLiveConnected || listeningMode !== 'human') return;

    const interval = window.setInterval(async () => {
      if (
        isMutedRef.current ||
        playerRef.current?.isPlaying() ||
        awaitingCoachReplyRef.current ||
        turnCheckInFlightRef.current ||
        wsRef.current?.readyState !== WebSocket.OPEN
      ) {
        return;
      }

      const transcript = liveInputBufferRef.current.trim();
      const words = transcript.split(/\s+/).filter(Boolean).length;
      if (words === 0 || !lastVoiceActivityMsRef.current) {
        return;
      }

      const now = Date.now();
      const silenceMs = now - lastVoiceActivityMsRef.current;

      const minSilenceForCheck = words === 1 ? 2600 : 1150;
      if (silenceMs < minSilenceForCheck) {
        return;
      }

      // If speaker paused silently for >= 5.5s after talking, treat turn as complete
      if (silenceMs >= 5500) {
        awaitingCoachReplyRef.current = true;
        turnCompleteReceivedRef.current = false;
        setListeningHint('');
        wsRef.current.send(JSON.stringify({ type: 'activityEnd' }));
        return;
      }

      if (now - lastTurnCheckAtMsRef.current < 1400) {
        return;
      }

      lastTurnCheckAtMsRef.current = now;
      turnCheckInFlightRef.current = true;
      const checkEpoch = turnEpochRef.current;

      const lastCoachTurn = [...turnsRef.current].reverse().find((t) => t.role === 'coach');
      const currentQuestion = lastCoachTurn?.text || topicRef.current.starterPrompt;
      const spokenSec = answerStartMsRef.current
        ? Math.round((now - answerStartMsRef.current) / 1000)
        : 0;

      try {
        const res = await fetch('/api/coach/turn-check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: currentQuestion,
            transcript,
            silenceMs,
            elapsedSeconds: spokenSec,
            targetSeconds: topicRef.current.targetSeconds,
          }),
        });
        const data = await res.json();

        // Discard if user started speaking again while check was in flight
        if (checkEpoch !== turnEpochRef.current || awaitingCoachReplyRef.current) {
          return;
        }

        if (data.complete && wsRef.current?.readyState === WebSocket.OPEN) {
          awaitingCoachReplyRef.current = true;
          turnCompleteReceivedRef.current = false;
          setListeningHint('');
          wsRef.current.send(JSON.stringify({ type: 'activityEnd' }));
        } else {
          setListeningHint(data.reason || 'Holding through thinking pause...');
        }
      } catch {
        // Hold patiently on transient failure
      } finally {
        turnCheckInFlightRef.current = false;
      }
    }, 300);

    return () => window.clearInterval(interval);
  }, [isLiveConnected, listeningMode]);

  // Safety net: if the coach goes quiet after he spoke, nudge it once, then
  // reopen the mic so the call never gets stuck waiting.
  useEffect(() => {
    if (!isLiveConnected) return;
    let waitingSince = 0;
    let nudged = false;
    const interval = window.setInterval(() => {
      const ws = wsRef.current;
      const coachActive =
        (playerRef.current?.isPlaying() ?? false) || liveOutputBufferRef.current.trim().length > 0;
      if (!awaitingCoachReplyRef.current || coachActive || ws?.readyState !== WebSocket.OPEN) {
        waitingSince = 0;
        nudged = false;
        return;
      }
      if (!waitingSince) waitingSince = Date.now();
      const waited = Date.now() - waitingSince;
      if (waited > 9000 && !nudged) {
        nudged = true;
        const said = liveInputBufferRef.current.trim();
        ws.send(
          JSON.stringify({
            type: 'text',
            text: said
              ? `I said: "${said}". Please reply to that now.`
              : 'Please reply to what I just said. If you did not catch it, ask me to repeat it.',
          })
        );
      } else if (waited > 20000) {
        waitingSince = 0;
        nudged = false;
        awaitingCoachReplyRef.current = false;
        turnCompleteReceivedRef.current = true;
        lastVoiceActivityMsRef.current = 0;
        ws.send(JSON.stringify({ type: 'activityStart' }));
        setListeningHint('No reply came through. Say it again, or type it below.');
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isLiveConnected]);

  const analyzeAnswer = useCallback(
    async (questionAsked: string, userAnswer: string) => {
      const cleanAnswer = userAnswer.trim();
      if (!cleanAnswer || cleanAnswer.split(/\s+/).length < 4) return;

      setIsAnalyzing(true);
      try {
        const res = await fetch('/api/coach/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionAsked,
            userAnswer: cleanAnswer,
            role: roleRef.current,
            topic: topicRef.current,
            facts: factsRef.current,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to analyze answer.');
        }

        // A question or doubt is not graded; it goes on the Revisit list instead.
        if (data.isQuestion) {
          addRevisitRef.current(cleanAnswer, 'You asked about this', true);
          return;
        }

        const feedback: CoachingFeedback = {
          id: `fb-${Date.now()}`,
          questionAsked,
          userAnswer: cleanAnswer,
          timestamp: Date.now(),
          topicId: topicRef.current.id,
          roleTitle: roleRef.current.shortLabel,
          understanding: data.understanding || 'partial',
          gotRight: data.gotRight || '',
          gap: data.gap || '',
          presentBetter: Array.isArray(data.presentBetter) ? data.presentBetter : [],
          revisitConcept: data.revisitConcept || '',
          stressDetected: Boolean(data.stressDetected),
          mockScore: data.mockScore,
        };

        if (feedback.revisitConcept && feedback.understanding !== 'solid') {
          addRevisitRef.current(feedback.revisitConcept, feedback.gap);
        }

        setLatestFeedback(feedback);
        setSavedNotes((prev) => [feedback, ...prev].slice(0, 50));

        if (feedback.stressDetected) {
          setGentleMode(true);
        }
        if (typeof feedback.mockScore === 'number') {
          setMockScores((prev) => [...prev, feedback.mockScore!]);
        }
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Unable to review that answer right now.');
      } finally {
        setIsAnalyzing(false);
      }
    },
    []
  );

  const finalizeLiveUserTurnIfPending = useCallback(() => {
    const userText = liveInputBufferRef.current.trim();
    if (!userText) return;

    const elapsed = answerStartMsRef.current
      ? Math.max(1, Math.round((Date.now() - answerStartMsRef.current) / 1000))
      : Math.max(3, Math.round(userText.split(/\s+/).length / 2.2));

    const words = userText.split(/\s+/).filter(Boolean).length;
    const wpm = Math.round((words / elapsed) * 60);

    const lastCoachTurn = [...turnsRef.current].reverse().find((t) => t.role === 'coach');
    const questionAsked = lastCoachTurn?.text || topicRef.current.starterPrompt;

    const newTurn: ChatTurn = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: userText,
      timestamp: Date.now(),
      source: 'voice',
      durationSeconds: elapsed,
      wordCount: words,
      wpm,
    };

    setTurns((prev) => [...prev, newTurn]);
    liveInputBufferRef.current = '';
    setLiveInputPreview('');
    answerStartMsRef.current = null;
    timerActiveRef.current = false;

    void analyzeAnswer(questionAsked, userText);
  }, [analyzeAnswer]);

  const stopLiveVoice = useCallback(() => {
    finalizeLiveUserTurnIfPending();

    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'stop' }));
        }
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    if (inputCtxRef.current && inputCtxRef.current.state !== 'closed') {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }

    if (playerRef.current) {
      playerRef.current.dispose();
      playerRef.current = null;
    }

    setIsLiveConnected(false);
    setIsConnecting(false);
    setCoachSpeaking(false);
    setMicLevel(0);
    setLiveInputPreview('');
    setLiveOutputPreview('');
    setListeningHint('');
    answerStartMsRef.current = null;
    timerActiveRef.current = false;
    lastVoiceActivityMsRef.current = 0;
    awaitingCoachReplyRef.current = false;
    turnCompleteReceivedRef.current = true;
    turnCheckInFlightRef.current = false;
  }, [finalizeLiveUserTurnIfPending]);

  useEffect(() => {
    return () => {
      stopLiveVoice();
    };
  }, [stopLiveVoice]);

  const startLiveVoice = useCallback(async () => {
    setErrorMessage(null);
    setIsConnecting(true);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone capture is not available in this browser context.');
      }

      const player = new Pcm24kPlayer();
      player.ensureContext();
      playerRef.current = player;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      let inputCtx: AudioContext;
      try {
        inputCtx = new AudioContext({ sampleRate: 16000 });
      } catch {
        inputCtx = new AudioContext();
      }
      if (inputCtx.state === 'suspended') {
        await inputCtx.resume();
      }
      inputCtxRef.current = inputCtx;

      const finishCoachTurn = () => {
        setCoachSpeaking(false);
        awaitingCoachReplyRef.current = false;
        lastVoiceActivityMsRef.current = 0;
        if (
          (listeningModeRef.current === 'manual' || listeningModeRef.current === 'human') &&
          wsRef.current?.readyState === WebSocket.OPEN
        ) {
          wsRef.current.send(JSON.stringify({ type: 'activityStart' }));
          setListeningHint('Listening...');
        }
      };

      player.setOnIdle(() => {
        if (!turnCompleteReceivedRef.current) {
          return;
        }
        finishCoachTurn();
      });

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live`);
      wsRef.current = ws;
      let receivedReady = false;
      let closedByError = false;

      ws.onopen = () => {
        turnCompleteReceivedRef.current = false;
        awaitingCoachReplyRef.current = true;
        ws.send(
          JSON.stringify({
            type: 'start',
            role: roleRef.current,
            topic: topicRef.current,
            facts: factsRef.current,
            voiceName,
            listeningMode: listeningModeRef.current,
            gentleMode: gentleModeRef.current,
            mockQuestionIndex: mockIndexRef.current,
            topics: TOPIC_REFS,
            revisit: revisitRef.current,
          })
        );
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);

        if (msg.type === 'ready') {
          receivedReady = true;
          setIsConnecting(false);
          setIsLiveConnected(true);
          answerStartMsRef.current = Date.now();
          timerActiveRef.current = true;
          awaitingCoachReplyRef.current = true;
          turnCompleteReceivedRef.current = false;
          lastVoiceActivityMsRef.current = 0;

          ws.send(
            JSON.stringify({
              type: 'text',
              // Like a real call: say hello, then let him choose. Never jump into a topic.
              text:
                topicRef.current.id === OPEN_TOPIC.id
                  ? 'The call just started. Say a warm, one-line hello like a teammate joining a call. Then ask what he wants to work on today: his projects, optimizing code, why he chose things, Python with AWS, or any doubt. Then stop and wait. Do not ask a practice question yet.'
                  : `The call just started. Say a warm, one-line hello. Mention he is on "${topicRef.current.title}" and ask if he wants to start there or work on something else. Then stop and wait. Do not ask a practice question yet.`,
            })
          );

          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          const silentGain = inputCtx.createGain();
          silentGain.gain.value = 0;

          processor.onaudioprocess = (e) => {
            const channel = e.inputBuffer.getChannelData(0);
            const isCoachTalking = playerRef.current?.isPlaying() ?? false;

            let sum = 0;
            for (let i = 0; i < channel.length; i++) {
              sum += channel[i] * channel[i];
            }
            const rms = Math.sqrt(sum / channel.length);
            setMicLevel(isMutedRef.current || isCoachTalking ? 0 : rms);

            if (
              !isMutedRef.current &&
              !isCoachTalking &&
              !awaitingCoachReplyRef.current &&
              wsRef.current?.readyState === WebSocket.OPEN
            ) {
              if (rms > 0.032) {
                lastVoiceActivityMsRef.current = Date.now();
                turnEpochRef.current += 1;
                if (liveInputBufferRef.current.trim()) {
                  setListeningHint('Listening...');
                }
              }
              const pcm16k = downsampleTo16k(channel, inputCtx.sampleRate);
              const base64 = float32ToPcm16Base64(pcm16k);
              wsRef.current.send(JSON.stringify({ type: 'audio', audio: base64 }));
            }
          };

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(inputCtx.destination);
          processorRef.current = processor;
        } else if (msg.type === 'audio' && msg.audio) {
          finalizeLiveUserTurnIfPending();
          turnCompleteReceivedRef.current = false;
          playerRef.current?.enqueue(msg.audio);
          setCoachSpeaking(true);
          setListeningHint('');
        } else if (msg.type === 'inputTranscript' && msg.text) {
          if (!answerStartMsRef.current) {
            answerStartMsRef.current = Date.now();
            timerActiveRef.current = true;
          }
          lastVoiceActivityMsRef.current = Date.now();
          turnEpochRef.current += 1;
          liveInputBufferRef.current = `${liveInputBufferRef.current} ${msg.text}`.trim();
          setLiveInputPreview(liveInputBufferRef.current);
          setListeningHint('Listening...');
        } else if (msg.type === 'outputTranscript' && msg.text) {
          finalizeLiveUserTurnIfPending();
          liveOutputBufferRef.current = `${liveOutputBufferRef.current} ${msg.text}`.trim();
          setLiveOutputPreview(liveOutputBufferRef.current);
        } else if (msg.type === 'uiAction' && msg.action) {
          uiActionHandlerRef.current(msg.action as UiAction);
        } else if (msg.type === 'sources' && Array.isArray(msg.sources)) {
          pendingSourcesRef.current = msg.sources;
        } else if (msg.type === 'interrupted') {
          playerRef.current?.interrupt();
          turnCompleteReceivedRef.current = true;
          setCoachSpeaking(false);
          awaitingCoachReplyRef.current = false;
        } else if (msg.type === 'turnComplete') {
          turnCompleteReceivedRef.current = true;
          if (!playerRef.current?.isPlaying()) {
            finishCoachTurn();
          }
          const coachText = liveOutputBufferRef.current.trim();
          if (coachText) {
            setTurns((prev) => [
              ...prev,
              {
                id: `coach-${Date.now()}`,
                role: 'coach',
                text: coachText,
                timestamp: Date.now(),
                source: 'voice',
                sources: pendingSourcesRef.current.length ? pendingSourcesRef.current : undefined,
              },
            ]);
            pendingSourcesRef.current = [];
            liveOutputBufferRef.current = '';
            setLiveOutputPreview('');
          }
          if (!answerStartMsRef.current) {
            answerStartMsRef.current = Date.now();
            timerActiveRef.current = true;
          }
        } else if (msg.type === 'error') {
          closedByError = true;
          setErrorMessage(msg.error || 'Live voice connection failed.');
          stopLiveVoice();
        } else if (msg.type === 'closed') {
          stopLiveVoice();
        }
      };

      ws.onerror = () => {
        closedByError = true;
        setErrorMessage('Could not connect to live voice server. Please try again.');
        stopLiveVoice();
      };

      ws.onclose = () => {
        if (!receivedReady && !closedByError && wsRef.current === ws) {
          setErrorMessage('Call disconnected before connecting. Please try again.');
          stopLiveVoice();
        }
      };
    } catch (err) {
      setIsConnecting(false);
      setErrorMessage(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow microphone access or type your answers below.'
          : err instanceof Error
            ? err.message
            : 'Unable to start microphone.'
      );
      stopLiveVoice();
    }
  }, [finalizeLiveUserTurnIfPending, stopLiveVoice, voiceName]);

  const handleToggleLive = () => {
    if (isLiveConnected || isConnecting) {
      stopLiveVoice();
    } else {
      void startLiveVoice();
    }
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    isMutedRef.current = next;
    setIsMuted(next);
  };

  const handleFinishSpeaking = () => {
    if (!isLiveConnected || wsRef.current?.readyState !== WebSocket.OPEN) return;
    awaitingCoachReplyRef.current = true;
    turnCompleteReceivedRef.current = false;
    setListeningHint('');
    wsRef.current.send(JSON.stringify({ type: 'activityEnd' }));
  };

  const handleInterruptCoach = () => {
    playerRef.current?.interrupt();
    turnCompleteReceivedRef.current = true;
    setCoachSpeaking(false);
    awaitingCoachReplyRef.current = false;
    lastVoiceActivityMsRef.current = 0;
    if (!answerStartMsRef.current) {
      answerStartMsRef.current = Date.now();
      timerActiveRef.current = true;
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'activityStart' }));
      setListeningHint('Listening...');
    }
  };

  const syncLiveContext = useCallback(
    (topic: PlanTopic, promptText?: string) => {
      if (isLiveConnected && wsRef.current?.readyState === WebSocket.OPEN) {
        if (promptText) {
          awaitingCoachReplyRef.current = true;
          turnCompleteReceivedRef.current = false;
          setListeningHint('');
        }
        wsRef.current.send(
          JSON.stringify({
            type: 'context',
            role: roleRef.current,
            topic,
            facts: factsRef.current,
            gentleMode: gentleModeRef.current,
            mockQuestionIndex: mockIndexRef.current,
            topics: TOPIC_REFS,
            revisit: revisitRef.current,
            prompt: promptText,
          })
        );
      }
    },
    [isLiveConnected]
  );

  const handleSelectTopic = (topic: PlanTopic) => {
    setSelectedTrack(topic.trackId);
    setSelectedTopic(topic);
    setShared(null);
    setActiveNav('practice');
    setLatestFeedback(null);
    answerStartMsRef.current = isLiveConnected ? Date.now() : null;
    timerActiveRef.current = isLiveConnected;

    const starterSnippet = INITIAL_DEBUG_SNIPPETS[topic.id] || null;
    setDebugSnippet(starterSnippet);

    if (topic.mode === 'mock') {
      setMockScores([]);
      setMockQuestionIndex(1);
    }

    // The coach opens the topic in its own words: by voice on a call, or in
    // the chat otherwise. Nothing scripted is shown.
    setTurns([]);
    const openCue = `He switched to "${topic.title}" (${topic.subtitle}). Open it in your own words, naturally, with one question that fits what you know about him so far. Do not read a scripted question.`;
    if (isLiveConnected) {
      syncLiveContext(topic, openCue);
    } else {
      void openTopicInChat(topic, openCue);
    }
  };

  const openTopicInChat = async (topic: PlanTopic, cue: string) => {
    setIsSendingTurn(true);
    try {
      const res = await fetch('/api/coach/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [],
          userMessage: cue,
          action: 'next',
          role: roleRef.current,
          topic,
          facts: factsRef.current,
          gentleMode: gentleModeRef.current,
          mockQuestionIndex: 1,
          topics: TOPIC_REFS,
          revisit: revisitRef.current,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Coach could not open the topic.');
      // Ignore the reply if he already moved to another topic.
      if (topicRef.current.id !== topic.id) return;
      setTurns([{ id: `coach-${Date.now()}`, role: 'coach', text: data.reply, timestamp: Date.now(), source: 'text' }]);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Coach could not open the topic.');
      setTurns([{ id: `topic-${Date.now()}`, role: 'coach', text: topic.starterPrompt, timestamp: Date.now(), source: 'text' }]);
    } finally {
      setIsSendingTurn(false);
    }
  };

  const handleSelectTrack = (trackId: TrackId) => {
    setSelectedTrack(trackId);
    const firstTopic = PLAN_TOPICS.find((t) => t.trackId === trackId);
    if (firstTopic) {
      handleSelectTopic(firstTopic);
    }
  };

  const addNotice = (text: string, undo?: () => void) => {
    const id = `notice-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setNotices((prev) => [...prev.slice(-2), { id, text, undo }]);
    window.setTimeout(() => setNotices((prev) => prev.filter((n) => n.id !== id)), 8000);
  };

  const addRevisit = (concept: string, note: string, fromDoubt = false) => {
    const clean = concept.trim().replace(/\s+/g, ' ');
    if (!clean) return;
    const label = clean.length > 80 ? `${clean.slice(0, 77)}...` : clean;
    let added = false;
    setRevisit((prev) => {
      if (prev.some((r) => r.concept.toLowerCase() === label.toLowerCase())) return prev;
      added = true;
      return [
        { id: `rv-${Date.now()}`, concept: label, note, topicId: topicRef.current.id, timestamp: Date.now() },
        ...prev,
      ].slice(0, 20);
    });
    if (added || !fromDoubt) addNotice(`Added to Revisit: ${label}`);
  };
  addRevisitRef.current = addRevisit;

  // Applies a screen change the coach asked for, based on what the user said.
  const applyUiAction = (action: UiAction) => {
    switch (action.type) {
      case 'switch_topic': {
        const topic = PLAN_TOPICS.find((tp) => tp.id === action.topicId);
        if (topic && topic.id !== topicRef.current.id) {
          handleSelectTopic(topic);
          addNotice(`Switched to ${topic.title}`);
        }
        break;
      }
      case 'show_code_problem':
        void handleRequestNewSnippet();
        addNotice('New code problem on screen');
        break;
      case 'set_gentle':
        setGentleMode(action.on);
        addNotice(action.on ? 'Gentle pace on' : 'Back to normal pace');
        break;
      case 'save_fact': {
        const title = action.title.trim();
        const summary = action.summary.trim();
        if (!title || !summary) break;
        const before = factsRef.current;
        const index = before.findIndex((f) => f.title.toLowerCase() === title.toLowerCase());
        const next =
          index >= 0
            ? before.map((f, i) =>
                i === index
                  ? { ...f, summary, constraints: action.caveat?.trim() || f.constraints, enabled: true }
                  : f
              )
            : [
                ...before,
                { id: `fact-${Date.now()}`, title, summary, constraints: action.caveat?.trim() || '', enabled: true },
              ];
        setFacts(next);
        addNotice(index >= 0 ? `Updated your facts: ${title}` : `Saved to your facts: ${title}`, () =>
          setFacts(before)
        );
        break;
      }
      case 'add_revisit':
        addRevisit(action.concept, action.note || '');
        break;
      case 'show_on_screen': {
        setShared(action);
        // Keep a copy in the conversation so it is still there after the panel closes.
        const body =
          action.kind === 'code' ? `\`\`\`${action.language || ''}\n${action.content}\n\`\`\`` : action.content;
        setTurns((prev) => [
          ...prev,
          { id: `shared-${Date.now()}`, role: 'coach', text: `${action.title}\n${body}`, timestamp: Date.now(), source: 'voice' },
        ]);
        break;
      }
    }
  };
  uiActionHandlerRef.current = applyUiAction;

  const handleRequestNewSnippet = async () => {
    setIsGeneratingProblem(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/coach/problem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: selectedRole,
          topic: selectedTopic,
          focus: selectedRole.focusAreas.join(', '),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate a debugging problem.');

      const snippet: DebugSnippet = {
        id: `dbg-${Date.now()}`,
        title: data.title,
        language: data.language,
        context: data.context,
        code: data.code,
      };
      setDebugSnippet(snippet);

      if (data.coachPrompt) {
        setTurns((prev) => [
          ...prev,
          {
            id: `coach-dbg-${Date.now()}`,
            role: 'coach',
            text: data.coachPrompt,
            timestamp: Date.now(),
            source: 'text',
          },
        ]);
        if (isLiveConnected && wsRef.current?.readyState === WebSocket.OPEN) {
          awaitingCoachReplyRef.current = true;
          turnCompleteReceivedRef.current = false;
          setListeningHint('');
          wsRef.current.send(
            JSON.stringify({
              type: 'text',
              text: `A new buggy snippet "${snippet.title}" is on screen. Ask directly: "${data.coachPrompt}"`,
            })
          );
        }
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to generate debugging snippet.');
    } finally {
      setIsGeneratingProblem(false);
    }
  };

  const handleSendTypedAnswer = async (text: string) => {
    setErrorMessage(null);
    const lastCoachTurn = [...turnsRef.current].reverse().find((t) => t.role === 'coach');
    const questionAsked = lastCoachTurn?.text || selectedTopic.starterPrompt;

    const words = text.split(/\s+/).filter(Boolean).length;
    const estDuration = Math.max(5, Math.round(words / 2.2));

    const userTurn: ChatTurn = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: Date.now(),
      source: 'text',
      wordCount: words,
      durationSeconds: estDuration,
    };
    const nextTurns = [...turnsRef.current, userTurn];
    setTurns(nextTurns);

    if (isLiveConnected && wsRef.current?.readyState === WebSocket.OPEN) {
      awaitingCoachReplyRef.current = true;
      turnCompleteReceivedRef.current = false;
      setListeningHint('');
      wsRef.current.send(JSON.stringify({ type: 'text', text }));
      void analyzeAnswer(questionAsked, text);
      return;
    }

    setIsSendingTurn(true);
    void analyzeAnswer(questionAsked, text);

    try {
      const res = await fetch('/api/coach/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextTurns.map((t) => ({ role: t.role, text: t.text })),
          userMessage: text,
          action: 'answer',
          role: selectedRole,
          topic: selectedTopic,
          facts,
          gentleMode,
          mockQuestionIndex,
          topics: TOPIC_REFS,
          revisit,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Coach could not reply.');

      if (data.stressDetected) {
        setGentleMode(true);
      }
      if (Array.isArray(data.uiActions)) {
        data.uiActions.forEach((a: UiAction) => applyUiAction(a));
      }
      if (data.includeDebugSnippet && data.debugSnippet) {
        setDebugSnippet({
          id: `dbg-${Date.now()}`,
          ...data.debugSnippet,
        });
      }

      setTurns((prev) => [
        ...prev,
        {
          id: `coach-${Date.now()}`,
          role: 'coach',
          text: data.reply,
          timestamp: Date.now(),
          source: 'text',
        },
      ]);

      if (selectedTopic.mode === 'mock') {
        setMockQuestionIndex((idx) => Math.min(5, idx + 1));
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to reach the coach.');
    } finally {
      setIsSendingTurn(false);
    }
  };

  const handleQuickAction = async (action: CoachAction, doubtText?: string) => {
    setErrorMessage(null);

    if (action === 'debug') {
      await handleRequestNewSnippet();
      return;
    }
    if (action === 'easier') {
      setGentleMode(true);
    }

    const cueMap: Record<Exclude<CoachAction, 'debug'>, string> = {
      hint: 'I am stuck. Give one small hint only, not the full answer.',
      next: 'Move directly to the next question.',
      easier: 'I feel tired. Go easier with a simpler question.',
      doubt: `I have a doubt: ${doubtText || ''}`,
      'model-question': 'Give me 3 model questions for this topic.',
      'model-answer': 'Give me a model answer for your last question.',
    };

    // A doubt is shown in the conversation as the user's own words; it is never graded.
    if (action === 'doubt') {
      if (!doubtText?.trim()) return;
      addRevisit(doubtText, 'You asked about this', true);
      setTurns((prev) => [
        ...prev,
        {
          id: `user-doubt-${Date.now()}`,
          role: 'user',
          text: doubtText.trim(),
          timestamp: Date.now(),
          source: 'text',
        },
      ]);
    }

    if (isLiveConnected && wsRef.current?.readyState === WebSocket.OPEN) {
      awaitingCoachReplyRef.current = true;
      turnCompleteReceivedRef.current = false;
      setListeningHint('');
      wsRef.current.send(JSON.stringify({ type: 'text', text: cueMap[action] }));
      return;
    }

    const lastQuestion =
      [...turnsRef.current].reverse().find((t) => t.role === 'coach')?.text || selectedTopic.starterPrompt;
    const knowledge =
      action === 'doubt' || action === 'model-answer'
        ? retrieveKnowledge(
            action === 'doubt' ? `${doubtText} ${selectedTopic.title}` : `${lastQuestion} ${selectedTopic.title}`,
            facts,
            PLAN_TOPICS
          )
        : [];

    setIsSendingTurn(true);
    try {
      const res = await fetch('/api/coach/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: turnsRef.current.map((t) => ({ role: t.role, text: t.text })),
          userMessage: cueMap[action],
          action,
          topics: TOPIC_REFS,
          revisit,
          knowledge,
          role: selectedRole,
          topic: selectedTopic,
          facts,
          gentleMode: action === 'easier' ? true : gentleMode,
          mockQuestionIndex:
            action === 'next' && selectedTopic.mode === 'mock'
              ? Math.min(5, mockQuestionIndex + 1)
              : mockQuestionIndex,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Coach action failed.');

      if (action === 'next' && selectedTopic.mode === 'mock') {
        setMockQuestionIndex((idx) => Math.min(5, idx + 1));
      }
      if (Array.isArray(data.uiActions)) {
        data.uiActions.forEach((a: UiAction) => applyUiAction(a));
      }

      setTurns((prev) => [
        ...prev,
        {
          id: `coach-${Date.now()}`,
          role: 'coach',
          text: data.reply,
          timestamp: Date.now(),
          source: 'text',
          sources: Array.isArray(data.sources) && data.sources.length ? data.sources : undefined,
        },
      ]);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to complete coach action.');
    } finally {
      setIsSendingTurn(false);
    }
  };

  const handlePracticeAgain = () => {
    answerStartMsRef.current = isLiveConnected ? Date.now() : null;
    timerActiveRef.current = isLiveConnected;
    if (isLiveConnected && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'text',
          text: 'I want to retry answering that same question out loud. Wait for my answer.',
        })
      );
    }
  };

  const handleHearQuestionAloud = () => {
    const lastCoachTurn = [...turnsRef.current].reverse().find((t) => t.role === 'coach');
    const q = lastCoachTurn?.text || selectedTopic.starterPrompt;
    if (isLiveConnected && wsRef.current?.readyState === WebSocket.OPEN) {
      awaitingCoachReplyRef.current = true;
      turnCompleteReceivedRef.current = false;
      setListeningHint('');
      wsRef.current.send(
        JSON.stringify({
          type: 'text',
          text: `Read this question out loud directly: "${q}"`,
        })
      );
    }
  };

  const handleToggleTopicComplete = (topicId: string) => {
    setCompletedTopicIds((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId]
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <Header
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        isLiveConnected={isLiveConnected}
        isConnecting={isConnecting}
        onToggleLive={handleToggleLive}
      />

      <main>
        {activeNav === 'practice' && (
          <PracticeStage
            roles={DEFAULT_ROLES}
            selectedRole={selectedRole}
            onSelectRole={setSelectedRoleId}
            customRoleTitle={customRoleTitle}
            customRoleFocus={customRoleFocus}
            onChangeCustomRole={(title, focus) => {
              setCustomRoleTitle(title);
              setCustomRoleFocus(focus);
            }}
            selectedTrack={selectedTrack}
            onSelectTrack={handleSelectTrack}
            selectedTopic={selectedTopic}
            onSelectTopic={handleSelectTopic}
            voiceName={voiceName}
            onChangeVoice={setVoiceName}
            listeningMode={listeningMode}
            onChangeListeningMode={setListeningMode}
            gentleMode={gentleMode}
            onToggleGentleMode={() => setGentleMode((g) => !g)}
            isLiveConnected={isLiveConnected}
            isConnecting={isConnecting}
            isMuted={isMuted}
            onToggleLive={handleToggleLive}
            onToggleMute={handleToggleMute}
            onFinishSpeaking={handleFinishSpeaking}
            onInterruptCoach={handleInterruptCoach}
            micLevel={micLevel}
            coachSpeaking={coachSpeaking}
            liveInputPreview={liveInputPreview}
            liveOutputPreview={liveOutputPreview}
            listeningHint={listeningHint}
            notices={notices}
            onDismissNotice={(id) => setNotices((prev) => prev.filter((n) => n.id !== id))}
            shared={shared}
            onCloseShared={() => setShared(null)}
            revisit={revisit}
            onRemoveRevisit={(id) => setRevisit((prev) => prev.filter((r) => r.id !== id))}
            turns={turns}
            latestFeedback={latestFeedback}
            isAnalyzing={isAnalyzing}
            isSendingTurn={isSendingTurn}
            debugSnippet={debugSnippet}
            isGeneratingProblem={isGeneratingProblem}
            mockScores={mockScores}
            errorMessage={errorMessage}
            onDismissError={() => setErrorMessage(null)}
            onSendTypedAnswer={handleSendTypedAnswer}
            onQuickAction={handleQuickAction}
            onRequestNewSnippet={handleRequestNewSnippet}
            onPracticeAgain={handlePracticeAgain}
            onHearQuestionAloud={handleHearQuestionAloud}
          />
        )}

        {activeNav === 'plan' && (
          <StudyPlanView
            completedTopicIds={completedTopicIds}
            activeTopicId={selectedTopic.id}
            onToggleComplete={handleToggleTopicComplete}
            onStartTopic={handleSelectTopic}
          />
        )}

        {activeNav === 'facts' && (
          <ProjectFactsView
            facts={facts}
            onChangeFacts={setFacts}
            onResetDefaults={() => setFacts(DEFAULT_PROJECT_FACTS)}
          />
        )}

        {activeNav === 'notes' && (
          <SessionNotesView
            notes={savedNotes}
            onClearNotes={() => setSavedNotes([])}
          />
        )}
      </main>
    </div>
  );
}
