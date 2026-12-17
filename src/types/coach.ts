export type NavSection = 'practice' | 'plan' | 'facts' | 'notes';

export type TrackId = 'projects' | 'optimize' | 'justify' | 'cloud' | 'rounds';

export type VoiceName = 'Charon' | 'Puck' | 'Zephyr' | 'Fenrir';

export type ListeningMode = 'human' | 'manual';

export type CoachAction = 'hint' | 'next' | 'easier' | 'debug' | 'doubt' | 'model-question' | 'model-answer';

export interface RoleProfile {
  id: string;
  title: string;
  shortLabel: string;
  experience: string;
  focusAreas: string[];
  description: string;
}

export interface ProjectFact {
  id: string;
  title: string;
  summary: string;
  constraints: string;
  enabled: boolean;
}

export interface PlanTopic {
  id: string;
  trackId: TrackId;
  title: string;
  subtitle: string;
  targetSeconds: number;
  starterPrompt: string;
  mode: 'intro' | 'project' | 'technical' | 'debug' | 'optimize' | 'mock' | 'revision';
  briefing?: string;
}

export interface DebugSnippet {
  id: string;
  title: string;
  language: 'python' | 'sql' | 'bash' | 'dockerfile';
  code: string;
  context: string;
}

export interface SourceLink {
  url: string;
  title?: string;
}

export interface ChatTurn {
  id: string;
  role: 'coach' | 'user';
  text: string;
  timestamp: number;
  source: 'voice' | 'text';
  durationSeconds?: number;
  wordCount?: number;
  wpm?: number;
  sources?: SourceLink[];
}

export interface CoachingFeedback {
  id: string;
  questionAsked: string;
  userAnswer: string;
  timestamp: number;
  topicId: string;
  roleTitle: string;
  durationSeconds: number;
  wordCount: number;
  wpm: number;
  paceStatus: 'steady' | 'fast' | 'slow';
  paceNote: string;
  clarityStatus: 'clear' | 'needs-structure' | 'rushed';
  gotRight: string;
  simpleFix: string;
  clarityNotes: string[];
  sayOutLoud: string;
  stressDetected: boolean;
  mockScore?: number;
}
