export type StudyMode =
  | "Deep focus"
  | "Practice"
  | "Revision"
  | "Reading"
  | "Note making"
  | "Video lesson"
  | "Flashcards"
  | "Mock test"
  | "Homework"
  | "Research"
  | "Coding & projects"
  | "Group study"
  | "Other study";

export type TaskPriority = "High" | "Medium" | "Low";

export interface StudySession {
  id: string;
  subject: string;
  topic: string;
  minutes: number;
  confidence: number;
  mode: StudyMode;
  /** ISO string or YYYY-MM-DD local study date */
  date: string;
  /** Creation / edit timestamp in ms for deterministic same-day sorting */
  createdAt?: number;
  sample?: boolean;
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  due: string;
  priority: TaskPriority;
  done: boolean;
  sample?: boolean;
}

export interface RevisionItem {
  id: string;
  subject: string;
  topic: string;
  /** YYYY-MM-DD local date when next review is scheduled */
  nextReviewDate: string;
  /** Current fixed interval in days (1 -> 3 -> 7 -> 14 -> 30) */
  intervalDays: number;
  /** Last confidence rating 1-5 */
  confidence: number;
  reviewCount: number;
  lastReviewedDate: string | null;
  sample?: boolean;
}

export interface FlashcardItem {
  id: string;
  subject: string;
  front: string;
  back: string;
  confidence: number;
  reviewCount: number;
  nextReviewDate: string;
  sample?: boolean;
}

export interface TrackerTimerState {
  running: boolean;
  startedAtMs: number | null;
  accumulatedMs: number;
  subject: string;
  mode: StudyMode;
  topic: string;
  confidence: number;
}

export type FocusInterval = "Focus" | "Short break" | "Long break";

export interface FocusTimerState {
  interval: FocusInterval;
  focusMinutes: number;
  running: boolean;
  endAtMs: number | null;
  remainingMs: number;
  subject: string;
}

export interface PersistedTimers {
  tracker: TrackerTimerState;
  focus: FocusTimerState;
}

export interface WorkspacePreferences {
  weeklyGoal: number;
  dailyGoal: number;
  dark: boolean;
  examDate: string;
  reducedMotion: boolean;
  reducedTransparency: boolean;
  soundEffects: boolean;
}

export interface WorkspaceSnapshot {
  version: 1;
  sessions: StudySession[];
  tasks: StudyTask[];
  notes: Record<string, string>;
  revisions?: RevisionItem[];
  flashcards?: FlashcardItem[];
  timers?: PersistedTimers;
  showSample: boolean;
  preferences: WorkspacePreferences;
}

export interface DailyActivityPoint {
  dateKey: string;
  dayLabel: string;
  shortLabel: string;
  minutes: number;
  sessionCount: number;
  isToday: boolean;
}

export interface SubjectSummary {
  name: string;
  weekMinutes: number;
  totalMinutes: number;
  sessionCount: number;
  averageConfidence: number | null;
  lastStudiedKey: string | null;
  daysSinceLastStudy: number | null;
}

export interface StudyAlert {
  id: string;
  kind: "date-gap" | "confidence" | "goal" | "exam";
  severity: "warning" | "info" | "positive";
  title: string;
  message: string;
  actionLabel: string;
  actionTo: string;
}

export interface SessionFilterState {
  query: string;
  subject: string;
  dateFrom: string;
  dateTo: string;
}
