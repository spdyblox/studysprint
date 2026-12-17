import type {
  FlashcardItem,
  RevisionItem,
  StudyMode,
  StudySession,
  StudyTask,
  TaskPriority,
} from "@/types/study";
import { STUDY_MODES, TASK_PRIORITIES } from "@/utils/constants";
import { isValidDateKey, parseLocalDateKey, todayKey, toLocalDateKey } from "@/utils/dates";

export interface RawSessionInput {
  id?: string;
  subject: string;
  topic: string;
  minutes: number | string;
  confidence: number | string;
  mode: string;
  date: string;
}

export type SessionValidationResult =
  | {
      valid: true;
      session: StudySession;
    }
  | {
      valid: false;
      errors: Record<string, string>;
    };

export function validateSessionInput(
  raw: RawSessionInput,
  now: Date = new Date(),
  existingCreatedAt?: number,
): SessionValidationResult {
  const errors: Record<string, string> = {};
  const subject = typeof raw.subject === "string" ? raw.subject.trim() : "";
  const topic = typeof raw.topic === "string" ? raw.topic.trim() : "";
  const minutesNum = Number(raw.minutes);
  const confidenceNum = Number(raw.confidence);
  const mode = raw.mode as StudyMode;
  const dateKey = toLocalDateKey(raw.date);
  const currentTodayKey = todayKey(now);

  if (!subject) {
    errors.subject = "Choose a subject.";
  } else if (subject.length > 60) {
    errors.subject = "Subject must be 60 characters or fewer.";
  }

  if (!topic) {
    errors.topic = "Enter the topic or chapter you studied.";
  } else if (topic.length > 120) {
    errors.topic = "Topic must be 120 characters or fewer.";
  }

  if (!Number.isFinite(minutesNum) || !Number.isInteger(minutesNum)) {
    errors.minutes = "Enter a whole number of minutes.";
  } else if (minutesNum < 1 || minutesNum > 1440) {
    errors.minutes = "Duration must be between 1 and 1,440 minutes (24 hours).";
  }

  if (!Number.isFinite(confidenceNum) || !Number.isInteger(confidenceNum)) {
    errors.confidence = "Select a confidence score from 1 to 5.";
  } else if (confidenceNum < 1 || confidenceNum > 5) {
    errors.confidence = "Confidence must be between 1 and 5.";
  }

  if (!STUDY_MODES.includes(mode)) {
    errors.mode = "Select a valid study mode.";
  }

  if (!raw.date || !dateKey || !isValidDateKey(dateKey)) {
    errors.date = "Enter a valid calendar date.";
  } else if (dateKey > currentTodayKey) {
    errors.date = "Study date cannot be in the future.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  const normalizedIso =
    dateKey === currentTodayKey && !existingCreatedAt
      ? now.toISOString()
      : parseLocalDateKey(dateKey).toISOString();

  return {
    valid: true,
    session: {
      id: raw.id || `ss_${Math.random().toString(36).slice(2, 10)}`,
      subject,
      topic,
      minutes: minutesNum,
      confidence: confidenceNum,
      mode,
      date: normalizedIso,
      createdAt: existingCreatedAt ?? now.getTime(),
      sample: false,
    },
  };
}

export interface RawTaskInput {
  id?: string;
  title: string;
  subject: string;
  due: string;
  priority: string;
}

export function validateTaskInput(
  raw: RawTaskInput,
): { valid: true; task: StudyTask } | { valid: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const subject = typeof raw.subject === "string" && raw.subject.trim() ? raw.subject.trim() : "General";
  const due = toLocalDateKey(raw.due);
  const priority = raw.priority as TaskPriority;

  if (!title) {
    errors.title = "Enter a task description.";
  } else if (title.length > 140) {
    errors.title = "Task name must be 140 characters or fewer.";
  }

  if (!due || !isValidDateKey(due)) {
    errors.due = "Choose a valid due date.";
  }

  if (!TASK_PRIORITIES.includes(priority)) {
    errors.priority = "Choose a valid priority.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    task: {
      id: raw.id || `st_${Math.random().toString(36).slice(2, 10)}`,
      title,
      subject,
      due,
      priority,
      done: false,
      sample: false,
    },
  };
}

export interface RawRevisionInput {
  subject: string;
  topic: string;
  confidence: number;
  nextReviewDate?: string;
}

export function validateRevisionInput(
  raw: RawRevisionInput,
  now: Date = new Date(),
): { valid: true; item: RevisionItem } | { valid: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const subject = typeof raw.subject === "string" ? raw.subject.trim() : "";
  const topic = typeof raw.topic === "string" ? raw.topic.trim() : "";
  const confidence = Number(raw.confidence);
  const nextReviewDate = raw.nextReviewDate ? toLocalDateKey(raw.nextReviewDate) : todayKey(now);

  if (!subject) errors.subject = "Choose a subject.";
  if (!topic) errors.topic = "Enter the topic to schedule for revision.";
  else if (topic.length > 120) errors.topic = "Topic must be 120 characters or fewer.";
  if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) {
    errors.confidence = "Choose confidence from 1 to 5.";
  }
  if (!nextReviewDate || !isValidDateKey(nextReviewDate)) {
    errors.nextReviewDate = "Choose a valid date.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    item: {
      id: `rev_${Math.random().toString(36).slice(2, 10)}`,
      subject,
      topic,
      nextReviewDate,
      intervalDays: confidence >= 4 ? 3 : 1,
      confidence,
      reviewCount: 0,
      lastReviewedDate: null,
      sample: false,
    },
  };
}

export interface RawFlashcardInput {
  subject: string;
  front: string;
  back: string;
}

export function validateFlashcardInput(
  raw: RawFlashcardInput,
  now: Date = new Date(),
): { valid: true; card: FlashcardItem } | { valid: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const subject = typeof raw.subject === "string" ? raw.subject.trim() : "";
  const front = typeof raw.front === "string" ? raw.front.trim() : "";
  const back = typeof raw.back === "string" ? raw.back.trim() : "";

  if (!subject) errors.subject = "Choose a subject.";
  if (!front) errors.front = "Enter the prompt or question.";
  else if (front.length > 240) errors.front = "Prompt must be 240 characters or fewer.";
  if (!back) errors.back = "Enter the answer or explanation.";
  else if (back.length > 600) errors.back = "Answer must be 600 characters or fewer.";

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    card: {
      id: `fc_${Math.random().toString(36).slice(2, 10)}`,
      subject,
      front,
      back,
      confidence: 3,
      reviewCount: 0,
      nextReviewDate: todayKey(now),
      sample: false,
    },
  };
}
