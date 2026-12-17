import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type {
  DailyActivityPoint,
  FlashcardItem,
  FocusInterval,
  FocusTimerState,
  RevisionItem,
  StudyAlert,
  StudySession,
  SubjectSummary,
  TrackerTimerState,
  WorkspacePreferences,
  WorkspaceSnapshot,
} from "@/types/study";
import {
  classifyRevisions,
  computeNextRevisionSchedule,
  getDailyStudyActivity,
  getDataDrivenAlerts,
  getRecentActivity,
  getStudyStreak,
  getSubjectSummaries,
  getWeakestSubject,
  getWeeklyGoalProgress,
  sortSessionsNewestFirst,
} from "@/utils/analytics";
import { playSoftCommitTone, playTimerCompleteChime } from "@/utils/audio";
import { DEFAULT_SUBJECTS } from "@/utils/constants";
import { addDaysToKey, todayKey } from "@/utils/dates";
import {
  createDefaultTimers,
  loadWorkspaceSnapshot,
  normalizeWorkspacePayload,
  saveWorkspaceSnapshot,
} from "@/utils/storage";
import {
  validateFlashcardInput,
  validateRevisionInput,
  validateSessionInput,
  validateTaskInput,
  type RawFlashcardInput,
  type RawRevisionInput,
  type RawSessionInput,
  type RawTaskInput,
} from "@/utils/validation";

interface ToastState {
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface WorkspaceContextValue {
  snapshot: WorkspaceSnapshot;
  orderedSessions: StudySession[];
  dailyActivity: {
    days: DailyActivityPoint[];
    totalMinutes: number;
    activeDays: number;
    maxMinutes: number;
    startKey: string;
    endKey: string;
  };
  weeklyProgress: {
    weekMinutes: number;
    goalMinutes: number;
    remainingMinutes: number;
    percent: number;
    averageConfidence: number | null;
    sessionCount: number;
  };
  streak: number;
  subjectSummaries: SubjectSummary[];
  weakestSubject: SubjectSummary | null;
  recentActivity: StudySession[];
  alerts: StudyAlert[];
  revisions: RevisionItem[];
  revisionQueue: {
    overdue: RevisionItem[];
    dueToday: RevisionItem[];
    upcoming: RevisionItem[];
  };
  flashcards: FlashcardItem[];
  tracker: TrackerTimerState;
  trackerElapsedMs: number;
  focus: FocusTimerState;
  focusRemainingMs: number;
  sessionModalOpen: boolean;
  editingSession: StudySession | null;
  prefilledSubject: string | null;
  prefilledMinutes: number | null;
  taskModalOpen: boolean;
  commandOpen: boolean;
  hasAnyModalOpen: boolean;
  toast: ToastState | null;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  openNewSessionModal: (subject?: string, minutes?: number) => void;
  openEditSessionModal: (session: StudySession) => void;
  closeSessionModal: () => void;
  saveSession: (raw: RawSessionInput) => { ok: true } | { ok: false; errors: Record<string, string> };
  deleteSession: (id: string) => void;
  openTaskModal: () => void;
  closeTaskModal: () => void;
  openCommandModal: () => void;
  closeCommandModal: () => void;
  addTask: (raw: RawTaskInput) => { ok: true } | { ok: false; errors: Record<string, string> };
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  addRevision: (raw: RawRevisionInput) => { ok: true } | { ok: false; errors: Record<string, string> };
  completeRevision: (id: string, confidence: number, logSessionMinutes?: number) => void;
  deleteRevision: (id: string) => void;
  addFlashcard: (raw: RawFlashcardInput) => { ok: true } | { ok: false; errors: Record<string, string> };
  reviewFlashcard: (id: string, remembered: boolean) => void;
  deleteFlashcard: (id: string) => void;
  startTracker: () => void;
  pauseTracker: () => void;
  resetTracker: () => void;
  finishTrackerAndSave: () => boolean;
  updateTrackerMeta: (patch: Partial<Pick<TrackerTimerState, "subject" | "mode" | "topic" | "confidence">>) => void;
  toggleFocusTimer: () => void;
  resetFocusTimer: () => void;
  switchFocusInterval: (interval: FocusInterval) => void;
  setFocusDuration: (minutes: number) => void;
  setFocusSubject: (subject: string) => void;
  updatePreferences: (patch: Partial<WorkspacePreferences>) => void;
  setTopicNote: (key: string, value: string) => void;
  clearSampleData: () => void;
  exportBackup: () => void;
  importBackup: (file: File) => Promise<void>;
  notify: (message: string, undo?: { label: string; handler: () => void }) => void;
  dismissToast: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function getFocusIntervalMs(interval: FocusInterval, focusMinutes: number): number {
  if (interval === "Focus") return focusMinutes * 60 * 1000;
  if (interval === "Short break") return 5 * 60 * 1000;
  return 15 * 60 * 1000;
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>(() => loadWorkspaceSnapshot());
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [prefilledSubject, setPrefilledSubject] = useState<string | null>(null);
  const [prefilledMinutes, setPrefilledMinutes] = useState<number | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [clockNow, setClockNow] = useState<number>(() => Date.now());
  const focusNotifiedEndRef = useRef<number | null>(null);

  const timers = snapshot.timers ?? createDefaultTimers();
  const tracker = timers.tracker;
  const focus = timers.focus;

  const notify = useCallback((message: string, undo?: { label: string; handler: () => void }) => {
    setToast({
      message,
      undoLabel: undo?.label,
      onUndo: undo?.handler,
    });
  }, []);

  useEffect(() => {
    const saved = saveWorkspaceSnapshot(snapshot);
    if (!saved) {
      setToast({ message: "Browser storage is full. Export a backup or clear older records." });
    }
  }, [snapshot]);

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", snapshot.preferences.dark ? "#10141C" : "#FAF2E2");
    }
    document.documentElement.classList.toggle("dark", snapshot.preferences.dark);
  }, [snapshot.preferences.dark]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), toast.onUndo ? 5500 : 3400);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Wall-clock synchronized 250ms tick whenever Tracker or Focus is active
  useEffect(() => {
    if (!tracker.running && !focus.running) return;
    setClockNow(Date.now());
    const id = window.setInterval(() => setClockNow(Date.now()), 250);
    const onVisibility = () => setClockNow(Date.now());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [tracker.running, focus.running]);

  const trackerElapsedMs = useMemo(() => {
    if (!tracker.running || tracker.startedAtMs === null) {
      return tracker.accumulatedMs;
    }
    return tracker.accumulatedMs + Math.max(0, clockNow - tracker.startedAtMs);
  }, [tracker.running, tracker.startedAtMs, tracker.accumulatedMs, clockNow]);

  const focusRemainingMs = useMemo(() => {
    if (!focus.running || focus.endAtMs === null) {
      return focus.remainingMs;
    }
    return Math.max(0, focus.endAtMs - clockNow);
  }, [focus.running, focus.endAtMs, focus.remainingMs, clockNow]);

  // Detect Focus completion accurately from wall-clock timestamp
  useEffect(() => {
    if (!focus.running || focus.endAtMs === null) return;
    if (clockNow >= focus.endAtMs && focusNotifiedEndRef.current !== focus.endAtMs) {
      focusNotifiedEndRef.current = focus.endAtMs;
      const completedInterval = focus.interval;
      const soundEnabled = snapshot.preferences.soundEffects;
      setSnapshot((prev) => {
        const cur = prev.timers ?? createDefaultTimers();
        return {
          ...prev,
          timers: {
            ...cur,
            focus: {
              ...cur.focus,
              running: false,
              endAtMs: null,
              remainingMs: 0,
            },
          },
        };
      });
      playTimerCompleteChime(soundEnabled);
      notify(`${completedInterval} interval finished.`);
    }
  }, [focus.running, focus.endAtMs, focus.interval, clockNow, snapshot.preferences.soundEffects, notify]);

  const orderedSessions = useMemo(
    () => sortSessionsNewestFirst(snapshot.sessions),
    [snapshot.sessions],
  );

  const dailyActivity = useMemo(
    () => getDailyStudyActivity(snapshot.sessions),
    [snapshot.sessions],
  );

  const weeklyProgress = useMemo(
    () => getWeeklyGoalProgress(snapshot.sessions, snapshot.preferences.weeklyGoal),
    [snapshot.sessions, snapshot.preferences.weeklyGoal],
  );

  const streak = useMemo(() => getStudyStreak(snapshot.sessions), [snapshot.sessions]);

  const subjectSummaries = useMemo(
    () => getSubjectSummaries(snapshot.sessions, DEFAULT_SUBJECTS),
    [snapshot.sessions],
  );

  const weakestSubject = useMemo(
    () => getWeakestSubject(subjectSummaries),
    [subjectSummaries],
  );

  const recentActivity = useMemo(
    () => getRecentActivity(snapshot.sessions, 5),
    [snapshot.sessions],
  );

  const alerts = useMemo(
    () =>
      getDataDrivenAlerts(
        snapshot.sessions,
        subjectSummaries,
        snapshot.preferences.weeklyGoal,
        snapshot.preferences.examDate,
      ),
    [snapshot.sessions, subjectSummaries, snapshot.preferences.weeklyGoal, snapshot.preferences.examDate],
  );

  const revisions = snapshot.revisions ?? [];
  const flashcards = snapshot.flashcards ?? [];

  const revisionQueue = useMemo(
    () => classifyRevisions(revisions),
    [revisions],
  );

  const openNewSessionModal = (subject?: string, minutes?: number) => {
    setEditingSession(null);
    setPrefilledSubject(subject ?? null);
    setPrefilledMinutes(minutes ?? null);
    setSessionModalOpen(true);
  };

  const openEditSessionModal = (session: StudySession) => {
    setEditingSession(session);
    setPrefilledSubject(null);
    setPrefilledMinutes(null);
    setSessionModalOpen(true);
  };

  const closeSessionModal = () => {
    setSessionModalOpen(false);
    setEditingSession(null);
    setPrefilledSubject(null);
    setPrefilledMinutes(null);
  };

  const saveSession = (raw: RawSessionInput) => {
    const result = validateSessionInput(
      { ...raw, id: editingSession?.id ?? raw.id },
      new Date(),
      editingSession?.createdAt,
    );
    if (!result.valid) {
      return { ok: false as const, errors: result.errors };
    }
    const entry = result.session;
    setSnapshot((prev) => {
      const exists = prev.sessions.some((s) => s.id === entry.id);
      const sessions = exists
        ? prev.sessions.map((s) => (s.id === entry.id ? entry : s))
        : [entry, ...prev.sessions];
      return { ...prev, sessions };
    });
    closeSessionModal();
    playSoftCommitTone(snapshot.preferences.soundEffects);
    notify(editingSession ? "Study session updated." : "Study session saved.");
    return { ok: true as const };
  };

  const deleteSession = (id: string) => {
    const target = snapshot.sessions.find((s) => s.id === id);
    if (!target) return;
    setSnapshot((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== id),
    }));
    notify(`Removed ${target.subject} session.`, {
      label: "Undo",
      handler: () => {
        setSnapshot((prev) => ({
          ...prev,
          sessions: prev.sessions.some((s) => s.id === target.id)
            ? prev.sessions
            : [target, ...prev.sessions],
        }));
      },
    });
  };

  const addTask = (raw: RawTaskInput) => {
    const result = validateTaskInput(raw);
    if (!result.valid) {
      return { ok: false as const, errors: result.errors };
    }
    setSnapshot((prev) => ({
      ...prev,
      tasks: [result.task, ...prev.tasks],
    }));
    setTaskModalOpen(false);
    playSoftCommitTone(snapshot.preferences.soundEffects);
    notify("Task added to your plan.");
    return { ok: true as const };
  };

  const toggleTask = (id: string) => {
    setSnapshot((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  };

  const deleteTask = (id: string) => {
    const target = snapshot.tasks.find((t) => t.id === id);
    if (!target) return;
    setSnapshot((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    notify("Task removed.", {
      label: "Undo",
      handler: () => {
        setSnapshot((prev) => ({
          ...prev,
          tasks: [target, ...prev.tasks],
        }));
      },
    });
  };

  const addRevision = (raw: RawRevisionInput) => {
    const res = validateRevisionInput(raw);
    if (!res.valid) return { ok: false as const, errors: res.errors };
    setSnapshot((prev) => ({
      ...prev,
      revisions: [res.item, ...(prev.revisions ?? [])],
    }));
    playSoftCommitTone(snapshot.preferences.soundEffects);
    notify(`Scheduled ${res.item.subject} revision.`);
    return { ok: true as const };
  };

  const completeRevision = (id: string, confidence: number, logSessionMinutes?: number) => {
    const target = revisions.find((r) => r.id === id);
    if (!target) return;
    const { nextIntervalDays, nextReviewDate } = computeNextRevisionSchedule(
      target.intervalDays,
      confidence,
    );
    const today = todayKey();
    setSnapshot((prev) => {
      let nextSessions = prev.sessions;
      if (logSessionMinutes && logSessionMinutes >= 1) {
        const res = validateSessionInput({
          subject: target.subject,
          topic: `${target.topic} (spaced review)`,
          minutes: logSessionMinutes,
          confidence,
          mode: "Revision",
          date: today,
        });
        if (res.valid) {
          nextSessions = [res.session, ...prev.sessions];
        }
      }
      return {
        ...prev,
        sessions: nextSessions,
        revisions: (prev.revisions ?? []).map((r) =>
          r.id === id
            ? {
                ...r,
                confidence,
                intervalDays: nextIntervalDays,
                nextReviewDate,
                reviewCount: r.reviewCount + 1,
                lastReviewedDate: today,
                sample: false,
              }
            : r,
        ),
      };
    });
    playSoftCommitTone(snapshot.preferences.soundEffects);
    notify(`Next review scheduled in ${nextIntervalDays} day${nextIntervalDays === 1 ? "" : "s"}.`);
  };

  const deleteRevision = (id: string) => {
    const target = revisions.find((r) => r.id === id);
    if (!target) return;
    setSnapshot((prev) => ({
      ...prev,
      revisions: (prev.revisions ?? []).filter((r) => r.id !== id),
    }));
    notify("Revision topic removed.", {
      label: "Undo",
      handler: () => {
        setSnapshot((prev) => ({
          ...prev,
          revisions: [target, ...(prev.revisions ?? [])],
        }));
      },
    });
  };

  const addFlashcard = (raw: RawFlashcardInput) => {
    const res = validateFlashcardInput(raw);
    if (!res.valid) return { ok: false as const, errors: res.errors };
    setSnapshot((prev) => ({
      ...prev,
      flashcards: [res.card, ...(prev.flashcards ?? [])],
    }));
    playSoftCommitTone(snapshot.preferences.soundEffects);
    notify("Flashcard added.");
    return { ok: true as const };
  };

  const reviewFlashcard = (id: string, remembered: boolean) => {
    const today = todayKey();
    setSnapshot((prev) => ({
      ...prev,
      flashcards: (prev.flashcards ?? []).map((card) => {
        if (card.id !== id) return card;
        const nextConfidence = remembered ? Math.min(5, card.confidence + 1) : Math.max(1, card.confidence - 1);
        const daysAhead = remembered ? (nextConfidence >= 4 ? 4 : 2) : 0;
        return {
          ...card,
          confidence: nextConfidence,
          reviewCount: card.reviewCount + 1,
          nextReviewDate: addDaysToKey(today, daysAhead),
          sample: false,
        };
      }),
    }));
  };

  const deleteFlashcard = (id: string) => {
    const target = flashcards.find((c) => c.id === id);
    if (!target) return;
    setSnapshot((prev) => ({
      ...prev,
      flashcards: (prev.flashcards ?? []).filter((c) => c.id !== id),
    }));
    notify("Flashcard removed.", {
      label: "Undo",
      handler: () => {
        setSnapshot((prev) => ({
          ...prev,
          flashcards: [target, ...(prev.flashcards ?? [])],
        }));
      },
    });
  };

  // Wall-clock persistent tracker controls
  const startTracker = () => {
    const now = Date.now();
    setSnapshot((prev) => {
      const cur = prev.timers ?? createDefaultTimers();
      if (cur.tracker.running) return prev;
      return {
        ...prev,
        timers: {
          ...cur,
          tracker: {
            ...cur.tracker,
            running: true,
            startedAtMs: now,
          },
        },
      };
    });
    notify("Study tracker running.");
  };

  const pauseTracker = () => {
    const now = Date.now();
    setSnapshot((prev) => {
      const cur = prev.timers ?? createDefaultTimers();
      if (!cur.tracker.running) return prev;
      const delta = cur.tracker.startedAtMs ? Math.max(0, now - cur.tracker.startedAtMs) : 0;
      return {
        ...prev,
        timers: {
          ...cur,
          tracker: {
            ...cur.tracker,
            running: false,
            startedAtMs: null,
            accumulatedMs: cur.tracker.accumulatedMs + delta,
          },
        },
      };
    });
  };

  const resetTracker = () => {
    setSnapshot((prev) => {
      const cur = prev.timers ?? createDefaultTimers();
      return {
        ...prev,
        timers: {
          ...cur,
          tracker: {
            ...cur.tracker,
            running: false,
            startedAtMs: null,
            accumulatedMs: 0,
          },
        },
      };
    });
    notify("Tracker reset.");
  };

  const finishTrackerAndSave = (): boolean => {
    const elapsedSeconds = Math.floor(trackerElapsedMs / 1000);
    if (elapsedSeconds < 60) {
      pauseTracker();
      notify("Sessions shorter than 1 minute are not saved.");
      return false;
    }
    const loggedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    const res = validateSessionInput({
      subject: tracker.subject,
      topic: tracker.topic.trim() || `${tracker.mode} session`,
      minutes: loggedMinutes,
      confidence: tracker.confidence,
      mode: tracker.mode,
      date: todayKey(),
    });
    if (!res.valid) return false;
    setSnapshot((prev) => {
      const cur = prev.timers ?? createDefaultTimers();
      return {
        ...prev,
        sessions: [res.session, ...prev.sessions],
        timers: {
          ...cur,
          tracker: {
            ...cur.tracker,
            running: false,
            startedAtMs: null,
            accumulatedMs: 0,
            topic: "",
          },
        },
      };
    });
    playSoftCommitTone(snapshot.preferences.soundEffects);
    notify(`Saved ${loggedMinutes}m ${tracker.subject} session.`);
    return true;
  };

  const updateTrackerMeta = (
    patch: Partial<Pick<TrackerTimerState, "subject" | "mode" | "topic" | "confidence">>,
  ) => {
    setSnapshot((prev) => {
      const cur = prev.timers ?? createDefaultTimers();
      return {
        ...prev,
        timers: {
          ...cur,
          tracker: {
            ...cur.tracker,
            ...patch,
          },
        },
      };
    });
  };

  // Wall-clock persistent Focus timer controls
  const toggleFocusTimer = () => {
    const now = Date.now();
    setSnapshot((prev) => {
      const cur = prev.timers ?? createDefaultTimers();
      const f = cur.focus;
      if (f.running) {
        const remaining = f.endAtMs ? Math.max(0, f.endAtMs - now) : f.remainingMs;
        return {
          ...prev,
          timers: {
            ...cur,
            focus: { ...f, running: false, endAtMs: null, remainingMs: remaining },
          },
        };
      }
      const baseMs =
        f.remainingMs > 0 ? f.remainingMs : getFocusIntervalMs(f.interval, f.focusMinutes);
      focusNotifiedEndRef.current = null;
      return {
        ...prev,
        timers: {
          ...cur,
          focus: {
            ...f,
            running: true,
            remainingMs: baseMs,
            endAtMs: now + baseMs,
          },
        },
      };
    });
  };

  const resetFocusTimer = () => {
    setSnapshot((prev) => {
      const cur = prev.timers ?? createDefaultTimers();
      const f = cur.focus;
      return {
        ...prev,
        timers: {
          ...cur,
          focus: {
            ...f,
            running: false,
            endAtMs: null,
            remainingMs: getFocusIntervalMs(f.interval, f.focusMinutes),
          },
        },
      };
    });
  };

  const switchFocusInterval = (interval: FocusInterval) => {
    setSnapshot((prev) => {
      const cur = prev.timers ?? createDefaultTimers();
      return {
        ...prev,
        timers: {
          ...cur,
          focus: {
            ...cur.focus,
            interval,
            running: false,
            endAtMs: null,
            remainingMs: getFocusIntervalMs(interval, cur.focus.focusMinutes),
          },
        },
      };
    });
  };

  const setFocusDuration = (minutes: number) => {
    const safeMin = Math.max(5, Math.min(120, Math.round(minutes)));
    setSnapshot((prev) => {
      const cur = prev.timers ?? createDefaultTimers();
      return {
        ...prev,
        timers: {
          ...cur,
          focus: {
            ...cur.focus,
            focusMinutes: safeMin,
            running: cur.focus.interval === "Focus" ? false : cur.focus.running,
            endAtMs: cur.focus.interval === "Focus" ? null : cur.focus.endAtMs,
            remainingMs:
              cur.focus.interval === "Focus" ? safeMin * 60 * 1000 : cur.focus.remainingMs,
          },
        },
      };
    });
  };

  const setFocusSubject = (subject: string) => {
    setSnapshot((prev) => {
      const cur = prev.timers ?? createDefaultTimers();
      return {
        ...prev,
        timers: {
          ...cur,
          focus: { ...cur.focus, subject },
        },
      };
    });
  };

  const updatePreferences = (patch: Partial<WorkspacePreferences>) => {
    setSnapshot((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  };

  const setTopicNote = (key: string, value: string) => {
    setSnapshot((prev) => ({
      ...prev,
      notes: { ...prev.notes, [key]: value },
    }));
  };

  const clearSampleData = () => {
    setSnapshot((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => !s.sample),
      tasks: prev.tasks.filter((t) => !t.sample),
      revisions: (prev.revisions ?? []).filter((r) => !r.sample),
      flashcards: (prev.flashcards ?? []).filter((f) => !f.sample),
      showSample: false,
    }));
    notify("Sample workspace records removed.");
  };

  const exportBackup = () => {
    const payload: WorkspaceSnapshot = {
      ...snapshot,
      sessions: snapshot.sessions.filter((s) => !s.sample),
      tasks: snapshot.tasks.filter((t) => !t.sample),
      revisions: (snapshot.revisions ?? []).filter((r) => !r.sample),
      flashcards: (snapshot.flashcards ?? []).filter((f) => !f.sample),
      showSample: false,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "studysprint-backup.json";
    link.click();
    URL.revokeObjectURL(url);
    notify("Backup downloaded.");
  };

  const importBackup = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      const normalized = normalizeWorkspacePayload(parsed);
      if (!normalized) {
        notify("That backup file is invalid or uses an unsupported format.");
        return;
      }
      setSnapshot(normalized);
      notify(`Imported ${normalized.sessions.length} study sessions.`);
    } catch {
      notify("Could not read backup JSON file.");
    }
  };

  const hasAnyModalOpen = sessionModalOpen || taskModalOpen || commandOpen;

  const value: WorkspaceContextValue = {
    snapshot,
    orderedSessions,
    dailyActivity,
    weeklyProgress,
    streak,
    subjectSummaries,
    weakestSubject,
    recentActivity,
    alerts,
    revisions,
    revisionQueue,
    flashcards,
    tracker,
    trackerElapsedMs,
    focus,
    focusRemainingMs,
    sessionModalOpen,
    editingSession,
    prefilledSubject,
    prefilledMinutes,
    taskModalOpen,
    commandOpen,
    hasAnyModalOpen,
    toast,
    searchQuery,
    setSearchQuery,
    openNewSessionModal,
    openEditSessionModal,
    closeSessionModal,
    saveSession,
    deleteSession,
    openTaskModal: () => setTaskModalOpen(true),
    closeTaskModal: () => setTaskModalOpen(false),
    openCommandModal: () => setCommandOpen(true),
    closeCommandModal: () => setCommandOpen(false),
    addTask,
    toggleTask,
    deleteTask,
    addRevision,
    completeRevision,
    deleteRevision,
    addFlashcard,
    reviewFlashcard,
    deleteFlashcard,
    startTracker,
    pauseTracker,
    resetTracker,
    finishTrackerAndSave,
    updateTrackerMeta,
    toggleFocusTimer,
    resetFocusTimer,
    switchFocusInterval,
    setFocusDuration,
    setFocusSubject,
    updatePreferences,
    setTopicNote,
    clearSampleData,
    exportBackup,
    importBackup,
    notify,
    dismissToast: () => setToast(null),
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
