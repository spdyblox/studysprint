import type {
  DailyActivityPoint,
  RevisionItem,
  SessionFilterState,
  StudyAlert,
  StudySession,
  SubjectSummary,
} from "@/types/study";
import {
  addDaysToKey,
  diffCalendarDays,
  formatMinutes,
  getRollingWeekKeys,
  parseLocalDateKey,
  todayKey,
  toLocalDateKey,
} from "@/utils/dates";

/**
 * V5.1 chronological ordering: sort by local calendar study date descending,
 * then by creation/timestamp descending for same-day entries.
 */
export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    const keyA = toLocalDateKey(a.date);
    const keyB = toLocalDateKey(b.date);
    if (keyA !== keyB) return keyB.localeCompare(keyA);

    const timeA = a.createdAt ?? new Date(a.date).getTime();
    const timeB = b.createdAt ?? new Date(b.date).getTime();
    return timeB - timeA;
  });
}

/**
 * "This week" is defined as today and the previous six calendar days (7 days inclusive).
 */
export function getRollingWeekSessions(
  sessions: StudySession[],
  now: Date = new Date(),
): StudySession[] {
  const keys = getRollingWeekKeys(now);
  const startKey = keys[0];
  const endKey = keys[keys.length - 1];
  return sessions.filter((session) => {
    const key = toLocalDateKey(session.date);
    return key >= startKey && key <= endKey;
  });
}

export function getDailyStudyActivity(
  sessions: StudySession[],
  now: Date = new Date(),
): {
  days: DailyActivityPoint[];
  totalMinutes: number;
  activeDays: number;
  maxMinutes: number;
  startKey: string;
  endKey: string;
} {
  const keys = getRollingWeekKeys(now);
  const currentToday = keys[keys.length - 1];

  const days: DailyActivityPoint[] = keys.map((key) => {
    const daySessions = sessions.filter((s) => toLocalDateKey(s.date) === key);
    const minutes = daySessions.reduce((sum, s) => sum + s.minutes, 0);
    const parsed = parseLocalDateKey(key);
    return {
      dateKey: key,
      dayLabel: parsed.toLocaleDateString(undefined, { weekday: "short" }),
      shortLabel: parsed.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      minutes,
      sessionCount: daySessions.length,
      isToday: key === currentToday,
    };
  });

  const totalMinutes = days.reduce((sum, d) => sum + d.minutes, 0);
  const activeDays = days.filter((d) => d.minutes > 0).length;
  const maxMinutes = Math.max(60, ...days.map((d) => d.minutes));

  return {
    days,
    totalMinutes,
    activeDays,
    maxMinutes,
    startKey: keys[0],
    endKey: currentToday,
  };
}

export function getWeeklyGoalProgress(
  sessions: StudySession[],
  weeklyGoalHours: number,
  now: Date = new Date(),
): {
  weekMinutes: number;
  goalMinutes: number;
  remainingMinutes: number;
  percent: number;
  averageConfidence: number | null;
  sessionCount: number;
} {
  const weekSessions = getRollingWeekSessions(sessions, now);
  const weekMinutes = weekSessions.reduce((sum, s) => sum + s.minutes, 0);
  const safeHours = Math.max(1, Math.min(50, weeklyGoalHours));
  const goalMinutes = safeHours * 60;
  const remainingMinutes = Math.max(0, goalMinutes - weekMinutes);
  const percent = goalMinutes > 0 ? Math.round((weekMinutes / goalMinutes) * 100) : 0;
  const averageConfidence = weekSessions.length
    ? weekSessions.reduce((sum, s) => sum + s.confidence, 0) / weekSessions.length
    : null;

  return {
    weekMinutes,
    goalMinutes,
    remainingMinutes,
    percent,
    averageConfidence,
    sessionCount: weekSessions.length,
  };
}

export function getStudyStreak(sessions: StudySession[], now: Date = new Date()): number {
  const studiedKeys = new Set(sessions.map((s) => toLocalDateKey(s.date)).filter(Boolean));
  let cursor = todayKey(now);
  if (!studiedKeys.has(cursor)) {
    cursor = addDaysToKey(cursor, -1);
  }
  let streak = 0;
  while (studiedKeys.has(cursor)) {
    streak += 1;
    cursor = addDaysToKey(cursor, -1);
  }
  return streak;
}

export function getSubjectSummaries(
  sessions: StudySession[],
  subjects: readonly string[],
  now: Date = new Date(),
): SubjectSummary[] {
  const weekSessions = getRollingWeekSessions(sessions, now);
  const currentToday = todayKey(now);
  const allSubjectNames = Array.from(
    new Set([...subjects, ...sessions.map((s) => s.subject)]),
  );

  return allSubjectNames.map((name) => {
    const items = sortSessionsNewestFirst(sessions.filter((s) => s.subject === name));
    const weekMinutes = weekSessions
      .filter((s) => s.subject === name)
      .reduce((sum, s) => sum + s.minutes, 0);
    const totalMinutes = items.reduce((sum, s) => sum + s.minutes, 0);
    const averageConfidence = items.length
      ? items.reduce((sum, s) => sum + s.confidence, 0) / items.length
      : null;
    const lastStudiedKey = items.length ? toLocalDateKey(items[0].date) : null;
    const daysSinceLastStudy = lastStudiedKey
      ? Math.max(0, diffCalendarDays(lastStudiedKey, currentToday))
      : null;

    return {
      name,
      weekMinutes,
      totalMinutes,
      sessionCount: items.length,
      averageConfidence,
      lastStudiedKey,
      daysSinceLastStudy,
    };
  });
}

export function getWeakestSubject(summaries: SubjectSummary[]): SubjectSummary | null {
  const candidates = summaries.filter((s) => s.averageConfidence !== null);
  if (!candidates.length) return null;
  return [...candidates].sort((a, b) => {
    const confDiff = (a.averageConfidence ?? 9) - (b.averageConfidence ?? 9);
    if (Math.abs(confDiff) > 0.05) return confDiff;
    return a.weekMinutes - b.weekMinutes;
  })[0];
}

export function getRecentActivity(
  sessions: StudySession[],
  limit = 5,
): StudySession[] {
  return sortSessionsNewestFirst(sessions).slice(0, limit);
}

export function filterSessions(
  sessions: StudySession[],
  filters: SessionFilterState,
): StudySession[] {
  const ordered = sortSessionsNewestFirst(sessions);
  const q = filters.query.trim().toLowerCase();

  return ordered.filter((session) => {
    if (filters.subject && filters.subject !== "All subjects" && session.subject !== filters.subject) {
      return false;
    }
    const key = toLocalDateKey(session.date);
    if (filters.dateFrom && key < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && key > filters.dateTo) {
      return false;
    }
    if (q) {
      const haystack = `${session.subject} ${session.topic} ${session.mode}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Transparent fixed-interval spaced revision ladder (1d -> 3d -> 7d -> 14d -> 30d).
 * Lower confidence resets shorter to consolidate understanding cleanly.
 */
const FIXED_REVISION_STEPS = [1, 3, 7, 14, 30];

export function computeNextRevisionSchedule(
  currentIntervalDays: number,
  confidenceRating: number,
  now: Date = new Date(),
): { nextIntervalDays: number; nextReviewDate: string } {
  const idx = FIXED_REVISION_STEPS.findIndex((step) => step >= currentIntervalDays);
  const safeIdx = idx === -1 ? FIXED_REVISION_STEPS.length - 1 : idx;

  let nextIdx = safeIdx;
  if (confidenceRating <= 2) {
    nextIdx = 0; // reset to 1 day when shaky
  } else if (confidenceRating === 3) {
    nextIdx = Math.max(0, safeIdx); // repeat current interval
  } else {
    nextIdx = Math.min(FIXED_REVISION_STEPS.length - 1, safeIdx + 1); // advance ladder
  }

  const nextIntervalDays = FIXED_REVISION_STEPS[nextIdx];
  return {
    nextIntervalDays,
    nextReviewDate: addDaysToKey(todayKey(now), nextIntervalDays),
  };
}

export function classifyRevisions(
  revisions: RevisionItem[],
  now: Date = new Date(),
): {
  overdue: RevisionItem[];
  dueToday: RevisionItem[];
  upcoming: RevisionItem[];
} {
  const current = todayKey(now);
  const sorted = [...revisions].sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));
  return {
    overdue: sorted.filter((r) => r.nextReviewDate < current),
    dueToday: sorted.filter((r) => r.nextReviewDate === current),
    upcoming: sorted.filter((r) => r.nextReviewDate > current),
  };
}

/**
 * Mandatory IAIB #6: Generates genuinely data-driven alerts including at least
 * one date-based alert derived from saved records.
 */
export function getDataDrivenAlerts(
  sessions: StudySession[],
  summaries: SubjectSummary[],
  weeklyGoalHours: number,
  examDate: string,
  now: Date = new Date(),
): StudyAlert[] {
  const alerts: StudyAlert[] = [];
  const currentToday = todayKey(now);
  const progress = getWeeklyGoalProgress(sessions, weeklyGoalHours, now);

  // 1. Date-based neglected subject alert (tracks calendar gap since last studied)
  const studiedWithGap = summaries
    .filter((s) => s.daysSinceLastStudy !== null && s.daysSinceLastStudy >= 3)
    .sort((a, b) => (b.daysSinceLastStudy ?? 0) - (a.daysSinceLastStudy ?? 0));

  const scienceSummary = summaries.find((s) => s.name === "Science");

  if (studiedWithGap.length > 0) {
    const topGap = studiedWithGap[0];
    alerts.push({
      id: `gap-${topGap.name}`,
      kind: "date-gap",
      severity: "warning",
      title: `${topGap.name} revision gap`,
      message: `No ${topGap.name} session recorded in ${topGap.daysSinceLastStudy} days (last studied ${topGap.lastStudiedKey}).`,
      actionLabel: "Plan a session",
      actionTo: "/plan",
    });
  } else if (scienceSummary && scienceSummary.sessionCount === 0) {
    alerts.push({
      id: "gap-science-none",
      kind: "date-gap",
      severity: "info",
      title: "Science not yet logged",
      message: "You have no Science sessions recorded yet. Schedule a starter block to keep balanced coverage.",
      actionLabel: "Plan Science",
      actionTo: "/plan",
    });
  } else if (sessions.length === 0) {
    alerts.push({
      id: "date-empty-start",
      kind: "date-gap",
      severity: "info",
      title: `No study logged for ${currentToday}`,
      message: "Your rolling 7-day timeline starts with your first session. Log 25–45 minutes to anchor today.",
      actionLabel: "Start tracker",
      actionTo: "/tracker",
    });
  } else {
    const newestKey = sortSessionsNewestFirst(sessions)[0]?.date
      ? toLocalDateKey(sortSessionsNewestFirst(sessions)[0].date)
      : currentToday;
    const idleDays = Math.max(0, diffCalendarDays(newestKey, currentToday));
    if (idleDays >= 2) {
      alerts.push({
        id: "date-idle",
        kind: "date-gap",
        severity: "warning",
        title: `${idleDays}-day pause detected`,
        message: `Your last recorded study session was on ${newestKey}. A short 20m block restores your streak.`,
        actionLabel: "Resume today",
        actionTo: "/tracker",
      });
    }
  }

  // 2. Date-based Exam horizon alert (when examDate is set and valid)
  if (examDate && /^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
    const daysLeft = diffCalendarDays(currentToday, examDate);
    if (daysLeft >= 0 && daysLeft <= 21) {
      alerts.push({
        id: "date-exam-horizon",
        kind: "exam",
        severity: daysLeft <= 7 ? "warning" : "info",
        title: daysLeft === 0 ? "Exam day is today" : `${daysLeft} days until exam target`,
        message:
          daysLeft === 0
            ? "Focus on light review and calm recall rather than heavy new material."
            : `Target date ${examDate} is approaching. Prioritise low-confidence topics this week.`,
        actionLabel: "Open insights",
        actionTo: "/insights",
      });
    }
  }

  // 3. Weekly goal shortfall or completion alert (rolling 7-day calculation)
  if (progress.remainingMinutes > 0) {
    alerts.push({
      id: "goal-remaining",
      kind: "goal",
      severity: "info",
      title: "Rolling 7-day target",
      message: `${formatMinutes(progress.remainingMinutes)} remaining to reach your ${weeklyGoalHours}h rolling weekly goal (${progress.percent}% complete).`,
      actionLabel: "Start studying",
      actionTo: "/tracker",
    });
  } else {
    alerts.push({
      id: "goal-met",
      kind: "goal",
      severity: "positive",
      title: "Weekly goal achieved",
      message: `You logged ${formatMinutes(progress.weekMinutes)} across the rolling 7-day window, meeting your ${weeklyGoalHours}h goal.`,
      actionLabel: "Review goals",
      actionTo: "/goals",
    });
  }

  // 4. Low-confidence subject alert (computed from saved confidence scores)
  const weakest = getWeakestSubject(summaries);
  if (weakest && weakest.averageConfidence !== null && weakest.averageConfidence <= 3.0) {
    alerts.push({
      id: `conf-${weakest.name}`,
      kind: "confidence",
      severity: "warning",
      title: `Low confidence in ${weakest.name}`,
      message: `Average confidence is ${weakest.averageConfidence.toFixed(1)} / 5 across ${weakest.sessionCount} session${weakest.sessionCount === 1 ? "" : "s"}.`,
      actionLabel: `Open ${weakest.name}`,
      actionTo: `/subjects/${encodeURIComponent(weakest.name)}`,
    });
  }

  return alerts;
}
