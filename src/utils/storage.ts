import type {
  FlashcardItem,
  PersistedTimers,
  RevisionItem,
  StudySession,
  StudyTask,
  WorkspaceSnapshot,
} from "@/types/study";
import { STORAGE_KEY, STUDY_MODES, TASK_PRIORITIES } from "@/utils/constants";
import { addDaysToKey, isValidDateKey, parseLocalDateKey, todayKey, toLocalDateKey } from "@/utils/dates";

function makeSampleDate(daysAgo: number, hour: number, minute: number): string {
  const key = addDaysToKey(todayKey(), -daysAgo);
  const d = parseLocalDateKey(key);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function createSampleSessions(): StudySession[] {
  return [
    {
      id: "s1",
      subject: "Mathematics",
      topic: "Quadratic equations",
      minutes: 48,
      confidence: 3,
      mode: "Practice",
      date: makeSampleDate(0, 10, 15),
      createdAt: new Date(makeSampleDate(0, 10, 15)).getTime(),
      sample: true,
    },
    {
      id: "s2",
      subject: "English",
      topic: "Analytical writing skills",
      minutes: 32,
      confidence: 4,
      mode: "Reading",
      date: makeSampleDate(1, 18, 30),
      createdAt: new Date(makeSampleDate(1, 18, 30)).getTime(),
      sample: true,
    },
    {
      id: "s3",
      subject: "Science",
      topic: "Life processes & respiration",
      minutes: 42,
      confidence: 2,
      mode: "Revision",
      date: makeSampleDate(3, 16, 10),
      createdAt: new Date(makeSampleDate(3, 16, 10)).getTime(),
      sample: true,
    },
    {
      id: "s4",
      subject: "Mathematics",
      topic: "Arithmetic progression",
      minutes: 55,
      confidence: 3,
      mode: "Deep focus",
      date: makeSampleDate(3, 11, 0),
      createdAt: new Date(makeSampleDate(3, 11, 0)).getTime(),
      sample: true,
    },
    {
      id: "s5",
      subject: "History",
      topic: "Historiography & sources",
      minutes: 28,
      confidence: 4,
      mode: "Note making",
      date: makeSampleDate(4, 19, 0),
      createdAt: new Date(makeSampleDate(4, 19, 0)).getTime(),
      sample: true,
    },
    {
      id: "s6",
      subject: "Science",
      topic: "Heredity and evolution",
      minutes: 36,
      confidence: 2,
      mode: "Practice",
      date: makeSampleDate(5, 14, 20),
      createdAt: new Date(makeSampleDate(5, 14, 20)).getTime(),
      sample: true,
    },
    {
      id: "s7",
      subject: "Geography",
      topic: "Monsoon & climate systems",
      minutes: 40,
      confidence: 4,
      mode: "Reading",
      date: makeSampleDate(6, 17, 45),
      createdAt: new Date(makeSampleDate(6, 17, 45)).getTime(),
      sample: true,
    },
  ];
}

export function createSampleTasks(): StudyTask[] {
  const today = todayKey();
  return [
    {
      id: "t1",
      sample: true,
      title: "Revise quadratic equation discriminant cases",
      subject: "Mathematics",
      due: today,
      priority: "High",
      done: true,
    },
    {
      id: "t2",
      sample: true,
      title: "Review Life Processes diagrams and flashcards",
      subject: "Science",
      due: today,
      priority: "High",
      done: false,
    },
    {
      id: "t3",
      sample: true,
      title: "Complete one timed English comprehension set",
      subject: "English",
      due: today,
      priority: "Medium",
      done: false,
    },
    {
      id: "t4",
      sample: true,
      title: "Annotate monsoon drainage map notes",
      subject: "Geography",
      due: today,
      priority: "Low",
      done: false,
    },
  ];
}

export function createSampleRevisions(): RevisionItem[] {
  const today = todayKey();
  return [
    {
      id: "r1",
      subject: "Science",
      topic: "Cellular respiration pathways (aerobic vs anaerobic)",
      nextReviewDate: today,
      intervalDays: 1,
      confidence: 2,
      reviewCount: 1,
      lastReviewedDate: addDaysToKey(today, -3),
      sample: true,
    },
    {
      id: "r2",
      subject: "Mathematics",
      topic: "Quadratic discriminant & root nature",
      nextReviewDate: today,
      intervalDays: 3,
      confidence: 3,
      reviewCount: 2,
      lastReviewedDate: addDaysToKey(today, -3),
      sample: true,
    },
    {
      id: "r3",
      subject: "History",
      topic: "Primary vs secondary historical sources",
      nextReviewDate: addDaysToKey(today, 2),
      intervalDays: 7,
      confidence: 4,
      reviewCount: 3,
      lastReviewedDate: addDaysToKey(today, -5),
      sample: true,
    },
  ];
}

export function createSampleFlashcards(): FlashcardItem[] {
  const today = todayKey();
  return [
    {
      id: "f1",
      subject: "Mathematics",
      front: "When does ax² + bx + c = 0 have two distinct real roots?",
      back: "When the discriminant Δ = b² − 4ac is strictly greater than 0.",
      confidence: 3,
      reviewCount: 1,
      nextReviewDate: today,
      sample: true,
    },
    {
      id: "f2",
      subject: "Science",
      front: "Where does glycolysis occur in the cell, and does it require oxygen?",
      back: "Glycolysis takes place in the cytoplasm and does not require oxygen.",
      confidence: 2,
      reviewCount: 0,
      nextReviewDate: today,
      sample: true,
    },
    {
      id: "f3",
      subject: "Geography",
      front: "Why do winds deflect right in the Northern Hemisphere?",
      back: "Because of the Coriolis effect caused by Earth's rotation from west to east.",
      confidence: 4,
      reviewCount: 2,
      nextReviewDate: addDaysToKey(today, 3),
      sample: true,
    },
  ];
}

export function createDefaultTimers(): PersistedTimers {
  return {
    tracker: {
      running: false,
      startedAtMs: null,
      accumulatedMs: 0,
      subject: "Mathematics",
      mode: "Deep focus",
      topic: "",
      confidence: 3,
    },
    focus: {
      interval: "Focus",
      focusMinutes: 25,
      running: false,
      endAtMs: null,
      remainingMs: 25 * 60 * 1000,
      subject: "Mathematics",
    },
  };
}

export function createDefaultSnapshot(): WorkspaceSnapshot {
  return {
    version: 1,
    sessions: createSampleSessions(),
    tasks: createSampleTasks(),
    notes: {},
    revisions: createSampleRevisions(),
    flashcards: createSampleFlashcards(),
    timers: createDefaultTimers(),
    showSample: true,
    preferences: {
      weeklyGoal: 8,
      dailyGoal: 90,
      dark: false,
      examDate: addDaysToKey(todayKey(), 45),
      reducedMotion: false,
      reducedTransparency: false,
      soundEffects: true,
    },
  };
}

export function normalizeWorkspacePayload(raw: unknown): WorkspaceSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  if (data.version !== 1 || !Array.isArray(data.sessions) || !Array.isArray(data.tasks)) {
    return null;
  }

  const currentToday = todayKey();
  const sessions: StudySession[] = [];
  for (const item of data.sessions) {
    if (!item || typeof item !== "object") continue;
    const s = item as Record<string, unknown>;
    const subject = typeof s.subject === "string" ? s.subject.trim() : "";
    const topic = typeof s.topic === "string" ? s.topic.trim() : "";
    const minutes = Number(s.minutes);
    const confidence = Number(s.confidence);
    const mode = s.mode as StudySession["mode"];
    const date = typeof s.date === "string" ? s.date : "";
    const dateKey = toLocalDateKey(date);

    if (
      !subject ||
      !topic ||
      !Number.isInteger(minutes) ||
      minutes < 1 ||
      minutes > 1440 ||
      !Number.isInteger(confidence) ||
      confidence < 1 ||
      confidence > 5 ||
      !STUDY_MODES.includes(mode) ||
      !dateKey ||
      !isValidDateKey(dateKey) ||
      dateKey > currentToday
    ) {
      continue;
    }

    sessions.push({
      id: typeof s.id === "string" && s.id ? s.id : `ss_${Math.random().toString(36).slice(2, 10)}`,
      subject,
      topic,
      minutes,
      confidence,
      mode,
      date,
      createdAt:
        typeof s.createdAt === "number" && Number.isFinite(s.createdAt)
          ? s.createdAt
          : new Date(date).getTime() || Date.now(),
      sample: Boolean(s.sample),
    });
  }

  const tasks: StudyTask[] = [];
  for (const item of data.tasks) {
    if (!item || typeof item !== "object") continue;
    const t = item as Record<string, unknown>;
    const title = typeof t.title === "string" ? t.title.trim() : "";
    const subject = typeof t.subject === "string" && t.subject.trim() ? t.subject.trim() : "General";
    const due = typeof t.due === "string" ? toLocalDateKey(t.due) : "";
    const priority = t.priority as StudyTask["priority"];
    if (!title || !due || !isValidDateKey(due) || !TASK_PRIORITIES.includes(priority)) {
      continue;
    }
    tasks.push({
      id: typeof t.id === "string" && t.id ? t.id : `st_${Math.random().toString(36).slice(2, 10)}`,
      title,
      subject,
      due,
      priority,
      done: Boolean(t.done),
      sample: Boolean(t.sample),
    });
  }

  const revisions: RevisionItem[] = [];
  if (Array.isArray(data.revisions)) {
    for (const item of data.revisions) {
      if (!item || typeof item !== "object") continue;
      const r = item as Record<string, unknown>;
      const subject = typeof r.subject === "string" ? r.subject.trim() : "";
      const topic = typeof r.topic === "string" ? r.topic.trim() : "";
      const nextReviewDate = typeof r.nextReviewDate === "string" ? toLocalDateKey(r.nextReviewDate) : "";
      const intervalDays = Number(r.intervalDays);
      const confidence = Number(r.confidence);
      if (
        !subject ||
        !topic ||
        !nextReviewDate ||
        !isValidDateKey(nextReviewDate) ||
        !Number.isFinite(intervalDays) ||
        !Number.isFinite(confidence)
      ) {
        continue;
      }
      revisions.push({
        id: typeof r.id === "string" && r.id ? r.id : `rev_${Math.random().toString(36).slice(2, 10)}`,
        subject,
        topic,
        nextReviewDate,
        intervalDays: Math.max(1, Math.min(90, Math.round(intervalDays))),
        confidence: Math.max(1, Math.min(5, Math.round(confidence))),
        reviewCount: Math.max(0, Math.round(Number(r.reviewCount) || 0)),
        lastReviewedDate:
          typeof r.lastReviewedDate === "string" && isValidDateKey(r.lastReviewedDate)
            ? r.lastReviewedDate
            : null,
        sample: Boolean(r.sample),
      });
    }
  } else if (Boolean(data.showSample)) {
    revisions.push(...createSampleRevisions());
  }

  const flashcards: FlashcardItem[] = [];
  if (Array.isArray(data.flashcards)) {
    for (const item of data.flashcards) {
      if (!item || typeof item !== "object") continue;
      const f = item as Record<string, unknown>;
      const subject = typeof f.subject === "string" ? f.subject.trim() : "";
      const front = typeof f.front === "string" ? f.front.trim() : "";
      const back = typeof f.back === "string" ? f.back.trim() : "";
      const nextReviewDate =
        typeof f.nextReviewDate === "string" && isValidDateKey(f.nextReviewDate)
          ? f.nextReviewDate
          : currentToday;
      if (!subject || !front || !back) continue;
      flashcards.push({
        id: typeof f.id === "string" && f.id ? f.id : `fc_${Math.random().toString(36).slice(2, 10)}`,
        subject,
        front,
        back,
        confidence: Math.max(1, Math.min(5, Math.round(Number(f.confidence) || 3))),
        reviewCount: Math.max(0, Math.round(Number(f.reviewCount) || 0)),
        nextReviewDate,
        sample: Boolean(f.sample),
      });
    }
  } else if (Boolean(data.showSample)) {
    flashcards.push(...createSampleFlashcards());
  }

  const defaultTimers = createDefaultTimers();
  const rawTimers = (data.timers && typeof data.timers === "object"
    ? data.timers
    : {}) as Record<string, unknown>;
  const rawTracker = (rawTimers.tracker && typeof rawTimers.tracker === "object"
    ? rawTimers.tracker
    : {}) as Record<string, unknown>;
  const rawFocus = (rawTimers.focus && typeof rawTimers.focus === "object"
    ? rawTimers.focus
    : {}) as Record<string, unknown>;

  const timers: PersistedTimers = {
    tracker: {
      running: Boolean(rawTracker.running),
      startedAtMs:
        typeof rawTracker.startedAtMs === "number" && Number.isFinite(rawTracker.startedAtMs)
          ? rawTracker.startedAtMs
          : null,
      accumulatedMs:
        typeof rawTracker.accumulatedMs === "number" && Number.isFinite(rawTracker.accumulatedMs)
          ? Math.max(0, rawTracker.accumulatedMs)
          : 0,
      subject:
        typeof rawTracker.subject === "string" && rawTracker.subject.trim()
          ? rawTracker.subject.trim()
          : defaultTimers.tracker.subject,
      mode: STUDY_MODES.includes(rawTracker.mode as StudySession["mode"])
        ? (rawTracker.mode as StudySession["mode"])
        : defaultTimers.tracker.mode,
      topic: typeof rawTracker.topic === "string" ? rawTracker.topic : "",
      confidence: Math.max(1, Math.min(5, Math.round(Number(rawTracker.confidence) || 3))),
    },
    focus: {
      interval:
        rawFocus.interval === "Short break" || rawFocus.interval === "Long break"
          ? rawFocus.interval
          : "Focus",
      focusMinutes:
        typeof rawFocus.focusMinutes === "number" &&
        Number.isFinite(rawFocus.focusMinutes) &&
        rawFocus.focusMinutes >= 5 &&
        rawFocus.focusMinutes <= 120
          ? Math.round(rawFocus.focusMinutes)
          : 25,
      running: Boolean(rawFocus.running),
      endAtMs:
        typeof rawFocus.endAtMs === "number" && Number.isFinite(rawFocus.endAtMs)
          ? rawFocus.endAtMs
          : null,
      remainingMs:
        typeof rawFocus.remainingMs === "number" && Number.isFinite(rawFocus.remainingMs)
          ? Math.max(0, rawFocus.remainingMs)
          : defaultTimers.focus.remainingMs,
      subject:
        typeof rawFocus.subject === "string" && rawFocus.subject.trim()
          ? rawFocus.subject.trim()
          : defaultTimers.focus.subject,
    },
  };

  const rawNotes = data.notes && typeof data.notes === "object" && !Array.isArray(data.notes)
    ? Object.fromEntries(
        Object.entries(data.notes as Record<string, unknown>).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      )
    : {};

  const prefs = (data.preferences && typeof data.preferences === "object"
    ? data.preferences
    : {}) as Record<string, unknown>;

  const weeklyGoal = Number.isFinite(Number(prefs.weeklyGoal))
    ? Math.min(50, Math.max(1, Math.round(Number(prefs.weeklyGoal))))
    : 8;
  const dailyGoal = Number.isFinite(Number(prefs.dailyGoal))
    ? Math.min(360, Math.max(15, Math.round(Number(prefs.dailyGoal))))
    : 90;
  const examDate =
    typeof prefs.examDate === "string" && isValidDateKey(prefs.examDate)
      ? prefs.examDate
      : addDaysToKey(currentToday, 45);

  return {
    version: 1,
    sessions,
    tasks,
    notes: rawNotes,
    revisions,
    flashcards,
    timers,
    showSample: Boolean(data.showSample),
    preferences: {
      weeklyGoal,
      dailyGoal,
      dark: Boolean(prefs.dark),
      examDate,
      reducedMotion: Boolean(prefs.reducedMotion),
      reducedTransparency: Boolean(prefs.reducedTransparency),
      soundEffects: prefs.soundEffects === undefined ? true : Boolean(prefs.soundEffects),
    },
  };
}

export function loadWorkspaceSnapshot(): WorkspaceSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSnapshot();
    const parsed = JSON.parse(raw);
    return normalizeWorkspacePayload(parsed) ?? createDefaultSnapshot();
  } catch {
    return createDefaultSnapshot();
  }
}

export function saveWorkspaceSnapshot(snapshot: WorkspaceSnapshot): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}
