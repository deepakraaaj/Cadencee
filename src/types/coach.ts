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
  understanding: 'solid' | 'partial' | 'shaky';
  gotRight: string;
  gap: string;
  presentBetter: string[];
  revisitConcept: string;
  stressDetected: boolean;
  mockScore?: number;
  // Older saved notes may still carry these.
  simpleFix?: string;
  sayOutLoud?: string;
}

export interface RevisitItem {
  id: string;
  concept: string;
  note: string;
  topicId?: string;
  timestamp: number;
}

// Changes the coach can make to the screen from what the user says.
export type UiAction =
  | { type: 'switch_topic'; topicId: string }
  | { type: 'show_code_problem' }
  | { type: 'set_gentle'; on: boolean }
  | { type: 'save_fact'; title: string; summary: string; caveat?: string }
  | { type: 'add_revisit'; concept: string; note?: string }
  | SharedItem;

// Something the coach puts on screen as text: code, logic steps, or an explanation.
export interface SharedItem {
  type: 'show_on_screen';
  kind: 'code' | 'logic' | 'explanation';
  title: string;
  content: string;
  language?: string;
}
