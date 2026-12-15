import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import "./StudySprintDashboard.css";

type Page = "overview" | "space" | "plan" | "tracker" | "log" | "goals" | "insights" | "focus" | "settings";
type Mode =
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

type Session = {
  id: string;
  subject: string;
  topic: string;
  minutes: number;
  confidence: number;
  mode: Mode;
  date: string;
  sample?: boolean;
};

type Task = {
  id: string;
  title: string;
  subject: string;
  due: string;
  priority: "High" | "Medium" | "Low";
  done: boolean;
  sample?: boolean;
};

const LOGO_SRC = "/assets/aistudio/Glossy_Glass_Study_Sprint_Logo__1__0351ece8.png";

const NAV: {
  group: string;
  items: {
    id: Page;
    label: string;
    icon: IconName;
  }[];
}[] = [
  {
    group: "Workspace",
    items: [{ id: "overview", label: "Overview", icon: "grid" }],
  },
  {
    group: "Study",
    items: [
      { id: "space", label: "Study Space", icon: "book" },
      { id: "plan", label: "Daily Plan", icon: "calendar" },
      { id: "tracker", label: "Study Tracker", icon: "timer" },
      { id: "log", label: "Study Log", icon: "list" },
    ],
  },
  {
    group: "Progress",
    items: [
      { id: "goals", label: "Goals & Streaks", icon: "target" },
      { id: "insights", label: "Insights", icon: "chart" },
    ],
  },
];

const MODES: Mode[] = [
  "Deep focus",
  "Practice",
  "Revision",
  "Reading",
  "Note making",
  "Video lesson",
  "Flashcards",
  "Mock test",
  "Homework",
  "Research",
  "Coding & projects",
  "Group study",
  "Other study",
];

const SUBJECTS = [
  "Mathematics",
  "Science",
  "English",
  "History",
  "Geography",
  "Marathi",
  "Hindi",
  "Computer",
];

const ago = (days: number, hour = 17, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const toLocalDateKey = (input: Date | string) => {
  const d = typeof input === "string" ? new Date(input) : input;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const todayKey = () => toLocalDateKey(new Date());

const isValidDateKey = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};

const STORAGE_KEY = "studysprint.iaib.v1";

type WorkspaceSnapshot = {
  sessions: Session[];
  tasks: Task[];
  weeklyGoal: number;
  dailyGoal: number;
  dark: boolean;
  reduceMotion: boolean;
  notes: Record<string, string>;
  examDate: string;
  showSample: boolean;
};

function readWorkspaceSnapshot(): WorkspaceSnapshot | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !Array.isArray(data.sessions) || !Array.isArray(data.tasks)) return null;
    const sessions: Session[] = data.sessions
      .filter(
        (item: any) =>
          item &&
          typeof item.id === "string" &&
          typeof item.subject === "string" &&
          item.subject.trim() &&
          typeof item.topic === "string" &&
          item.topic.trim() &&
          Number.isInteger(item.minutes) &&
          item.minutes >= 1 &&
          item.minutes <= 1440 &&
          Number.isInteger(item.confidence) &&
          item.confidence >= 1 &&
          item.confidence <= 5 &&
          typeof item.date === "string" &&
          !Number.isNaN(Date.parse(item.date)) &&
          isValidDateKey(toLocalDateKey(item.date)) &&
          toLocalDateKey(item.date) <= todayKey() &&
          MODES.includes(item.mode),
      )
      .map((item: Session) => ({ ...item }));
    const tasks: Task[] = data.tasks
      .filter(
        (item: any) =>
          item &&
          typeof item.id === "string" &&
          typeof item.title === "string" &&
          item.title.trim() &&
          typeof item.subject === "string" &&
          typeof item.due === "string" &&
          isValidDateKey(item.due) &&
          ["High", "Medium", "Low"].includes(item.priority) &&
          typeof item.done === "boolean",
      )
      .map((item: Task) => ({ ...item }));
    const preferences = data.preferences ?? {};
    return {
      sessions,
      tasks,
      weeklyGoal: Number.isFinite(preferences.weeklyGoal) ? Math.min(50, Math.max(1, preferences.weeklyGoal)) : 8,
      dailyGoal: Number.isFinite(preferences.dailyGoal) ? Math.min(360, Math.max(15, preferences.dailyGoal)) : 90,
      dark: Boolean(preferences.dark),
      reduceMotion:
        typeof preferences.reduceMotion === "boolean"
          ? preferences.reduceMotion
          : typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      notes: data.notes && typeof data.notes === "object" && !Array.isArray(data.notes) ? data.notes : {},
      examDate:
        typeof preferences.examDate === "string" && isValidDateKey(preferences.examDate)
          ? preferences.examDate
          : "2027-05-01",
      showSample: Boolean(data.showSample),
    };
  } catch {
    return null;
  }
}

const makeId = () => Math.random().toString(36).slice(2, 10);

const initialSessions: Session[] = [
  { id: "s1", subject: "Mathematics", topic: "Quadratic equations", minutes: 48, confidence: 3, mode: "Practice", date: ago(0, 10, 15), sample: true },
  { id: "s2", subject: "English", topic: "Writing skills", minutes: 32, confidence: 4, mode: "Reading", date: ago(1, 18, 30), sample: true },
  { id: "s3", subject: "Science", topic: "Life processes", minutes: 42, confidence: 2, mode: "Revision", date: ago(3, 16, 10), sample: true },
  { id: "s4", subject: "Mathematics", topic: "Arithmetic progression", minutes: 55, confidence: 3, mode: "Deep focus", date: ago(3, 11, 0), sample: true },
  { id: "s5", subject: "History", topic: "Historiography", minutes: 28, confidence: 4, mode: "Note making", date: ago(4, 19, 0), sample: true },
  { id: "s6", subject: "Science", topic: "Heredity", minutes: 36, confidence: 2, mode: "Practice", date: ago(5, 14, 20), sample: true },
  { id: "s7", subject: "Geography", topic: "Climate", minutes: 40, confidence: 4, mode: "Reading", date: ago(6, 17, 45), sample: true },
  { id: "s8", subject: "Mathematics", topic: "Linear equations", minutes: 35, confidence: 3, mode: "Practice", date: ago(7, 12, 5), sample: true },
];

const initialTasks: Task[] = [
  { id: "t1", sample: true, title: "Revise quadratic equations", subject: "Mathematics", due: todayKey(), priority: "High", done: true },
  { id: "t2", sample: true, title: "Read Life Processes", subject: "Science", due: todayKey(), priority: "High", done: false },
  { id: "t3", sample: true, title: "Complete English writing practice", subject: "English", due: todayKey(), priority: "Medium", done: false },
  { id: "t4", sample: true, title: "Review climate notes", subject: "Geography", due: todayKey(), priority: "Low", done: false },
];

type IconName =
  | "grid"
  | "book"
  | "calendar"
  | "timer"
  | "list"
  | "target"
  | "chart"
  | "settings"
  | "search"
  | "bell"
  | "plus"
  | "arrow"
  | "clock"
  | "flame"
  | "check"
  | "close"
  | "chevron"
  | "spark"
  | "more"
  | "download"
  | "upload"
  | "edit"
  | "trash"
  | "play"
  | "pause"
  | "refresh"
  | "filter"
  | "note"
  | "graduation"
  | "keyboard"
  | "zap"
  | "bookopen"
  | "dots"
  | "calendarcheck"
  | "stop"
  | "copy"
  | "circlecheck"
  | "code";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const base = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const paths: Record<IconName, ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.6" />
        <rect x="14" y="3" width="7" height="7" rx="1.6" />
        <rect x="3" y="14" width="7" height="7" rx="1.6" />
        <rect x="14" y="14" width="7" height="7" rx="1.6" />
      </>
    ),
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z" />
        <path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20M8 7h8M8 10h6" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2.5" />
        <path d="M7 3v4M17 3v4M3 10h18M8 15h3M8 18h6" />
      </>
    ),
    timer: (
      <>
        <circle cx="12" cy="13" r="8.5" />
        <path d="M12 8v5l3 2M9 2h6M18.5 5.5 20 4" />
      </>
    ),
    list: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />,
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    chart: <path d="M4 19V5M4 19h17M7 15l4-4 3 2 6-7M16 6h4v4" />,
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.3 1-1.4 2.4-1.6-.6a7.8 7.8 0 0 1-1.6.9l-.3 1.7h-2.8l-.3-1.7a7.8 7.8 0 0 1-1.6-.9l-1.6.6-1.4-2.4 1.3-1a7 7 0 0 1 0-1.8l-1.3-1 1.4-2.4 1.6.6a7.8 7.8 0 0 1 1.6-.9l.3-1.7h2.8l.3 1.7a7.8 7.8 0 0 1 1.6.9l1.6-.6 1.4 2.4-1.3 1a7 7 0 0 1-.1 1.7Z" />
      </>
    ),
    search: (
      <>
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 5 5" />
      </>
    ),
    bell: <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />,
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" />
      </>
    ),
    flame: (
      <>
        <path d="M12 22c4.5 0 7-3 7-7.2 0-3.2-2.1-5.8-4.8-8.8-.2 2.7-1.6 4-2.7 4.7C11.4 7.2 9.7 4.5 8 3c.4 4.5-3 7.2-3 11.5C5 18.7 7.8 22 12 22Z" />
        <path d="M12 22c-2 0-3.2-1.3-3.2-3.2 0-1.5.9-2.8 2.2-4.2.3 1.3 1.1 1.8 1.8 2.2.2-1.1.8-1.8 1.5-2.4.8 1.2 1.1 2.4 1.1 3.8 0 2.3-1.4 3.8-3.4 3.8Z" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    spark: (
      <>
        <path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z" />
        <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
      </>
    ),
    more: (
      <>
        <circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none" />
      </>
    ),
    download: <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />,
    upload: <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />,
    edit: (
      <>
        <path d="m4 16.5-.8 4.3 4.3-.8L20 7.5 16.5 4 4 16.5Z" />
        <path d="m14.5 6 3.5 3.5" />
      </>
    ),
    trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" />,
    play: <path d="m8 5 11 7-11 7V5Z" fill="currentColor" stroke="none" />,
    pause: <path d="M8 5h3v14H8zM15 5h3v14h-3z" fill="currentColor" stroke="none" />,
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5.5 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.5-3" />
      </>
    ),
    filter: <path d="M4 6h16M7 12h10M10 18h4" />,
    note: (
      <>
        <path d="M5 3h10l4 4v14H5z" />
        <path d="M14 3v5h5M8 13h8M8 17h6" />
      </>
    ),
    graduation: (
      <>
        <path d="m2 9 10-5 10 5-10 5L2 9Z" />
        <path d="M6 11v5c3.5 3 8.5 3 12 0v-5M22 9v6" />
      </>
    ),
    keyboard: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M8 16h8" />
      </>
    ),
    zap: <path d="m13 2-3 9h7l-6 11 1-9H5z" />,
    bookopen: (
      <path d="M2.5 5.5A2.5 2.5 0 0 1 5 3h6v17H5a2.5 2.5 0 0 0-2.5 2zM21.5 5.5A2.5 2.5 0 0 0 19 3h-6v17h6a2.5 2.5 0 0 1 2.5 2z" />
    ),
    dots: (
      <>
        <circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none" />
      </>
    ),
    calendarcheck: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2.5" />
        <path d="M7 3v4M17 3v4M3 10h18m-9 5 2 2 4-4" />
      </>
    ),
    stop: <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />,
    copy: (
      <>
        <rect x="8" y="8" width="12" height="12" rx="2" />
        <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
      </>
    ),
    circlecheck: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
      </>
    ),
    code: <path d="m16 18 6-6-6-6M8 6l-6 6 6 6" />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...base} aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function StudySprintLogo() {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <img
        src={LOGO_SRC}
        alt="StudySprint logo"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
      />
    );
  }

  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="StudySprint logo">
      <defs>
        <linearGradient id="ssCapBlue" x1="12" y1="36" x2="64" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#32A8FF" />
          <stop offset="55%" stopColor="#0E72F5" />
          <stop offset="100%" stopColor="#084BB8" />
        </linearGradient>
        <linearGradient id="ssNibBlue" x1="20" y1="64" x2="58" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2A9DFF" />
          <stop offset="50%" stopColor="#0A5EE0" />
          <stop offset="100%" stopColor="#063F9E" />
        </linearGradient>
        <linearGradient id="ssWingGold" x1="48" y1="14" x2="108" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE14D" />
          <stop offset="55%" stopColor="#FFB800" />
          <stop offset="100%" stopColor="#E08B00" />
        </linearGradient>
      </defs>
      <path d="M56 44C44 33 28 27 16 25c14-2 31 3 43 17z" fill="url(#ssWingGold)" />
      <path d="M64 46C55 31 41 21 29 18c15-1 30 7 39 24z" fill="url(#ssWingGold)" />
      <path d="M71 54C68 37 59 22 47 13c15 2 27 15 30 35z" fill="url(#ssWingGold)" />
      <path d="M71 74C75 51 75 29 66 13c15 4 21 22 14 48z" fill="url(#ssWingGold)" />
      <path d="M62 88C75 63 86 38 87 18c13-1 18 10 12 24-7 17-22 33-37 46z" fill="url(#ssWingGold)" />
      <path d="M39 39 14 54l11 6v8h28v-8l8-4.4v12a2.5 2.5 0 0 0 5 0V54L39 39Z" fill="url(#ssCapBlue)" />
      <path d="M25 68h28c1 14 7 25 14 33l-28 14-28-14c7-8 13-19 14-33Z" fill="url(#ssNibBlue)" />
      <circle cx="39" cy="91" r="6" fill="#FFFFFF" />
      <rect x="37.5" y="96" width="3" height="19" fill="#FFFFFF" />
      <path d="M39 42 19 54l20 11 20-11-20-12Z" fill="#7CD3FF" fillOpacity="0.35" />
    </svg>
  );
}

function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

function prettyDate(date: string) {
  const d = new Date(date);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function dateHeading() {
  return new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function last7Days(sessions: Session[]) {
  const today = startOfDay(new Date()).getTime();
  return sessions.filter(s => {
    const t = startOfDay(new Date(s.date)).getTime();
    return t <= today && t >= today - 6 * 86400000;
  });
}

function SectionTitle({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="ss-section-title">
      <div>
        {eyebrow && <div className="ss-eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`ss-card ${className}`}>{children}</section>;
}

function Progress({ value, color = "blue", label }: { value: number; color?: string; label: string }) {
  const progress = Math.max(0, Math.min(100, value)) / 100;
  return (
    <div
      className="ss-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
    >
      <span
        className={`ss-progress-fill ${color}`}
        style={{ "--ss-progress": progress } as React.CSSProperties}
      />
    </div>
  );
}

export const StudySprintDashboard = () => {
  const [savedWorkspace] = useState<WorkspaceSnapshot | null>(() => readWorkspaceSnapshot());
  const [page, setPage] = useState<Page>("overview");
  const [mobileMore, setMobileMore] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [sessions, setSessions] = useState<Session[]>(() => savedWorkspace?.sessions ?? initialSessions);
  const [tasks, setTasks] = useState<Task[]>(() => savedWorkspace?.tasks ?? initialTasks);
  const [weeklyGoal, setWeeklyGoal] = useState(() => savedWorkspace?.weeklyGoal ?? 8);
  const [dailyGoal, setDailyGoal] = useState(() => savedWorkspace?.dailyGoal ?? 90);
  const [dark, setDark] = useState(() => savedWorkspace?.dark ?? false);
  const [reduceMotion, setReduceMotion] = useState(
    () =>
      savedWorkspace?.reduceMotion ??
      (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches),
  );
  const [sessionModal, setSessionModal] = useState(false);
  const [editSession, setEditSession] = useState<Session | null>(null);
  const [taskModal, setTaskModal] = useState(false);
  const [subjectOpen, setSubjectOpen] = useState<string | null>(null);
  const [topicOpen, setTopicOpen] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>(() => savedWorkspace?.notes ?? {});
  const [promptOpen, setPromptOpen] = useState(false);
  const [promptType, setPromptType] = useState("Explain");
  const [promptTopic, setPromptTopic] = useState("Quadratic equations");
  const [promptOutput, setPromptOutput] = useState("");
  const [filterSubject, setFilterSubject] = useState("All subjects");
  const [focusLength, setFocusLength] = useState(25);
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusMode, setFocusMode] = useState<"Focus" | "Short break" | "Long break">("Focus");
  const [trackerMode, setTrackerMode] = useState<Mode>("Deep focus");
  const [trackerSubject, setTrackerSubject] = useState("Mathematics");
  const [trackerSeconds, setTrackerSeconds] = useState(0);
  const [trackerRunning, setTrackerRunning] = useState(false);
  const [toast, setToast] = useState("");
  const [taskDraft, setTaskDraft] = useState("");
  const [examDate, setExamDate] = useState(() => savedWorkspace?.examDate ?? "2027-05-01");
  const [showSample, setShowSample] = useState(() => savedWorkspace?.showSample ?? true);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          sessions,
          tasks,
          notes,
          showSample,
          preferences: { weeklyGoal, dailyGoal, dark, examDate, reduceMotion },
        }),
      );
    } catch (error) {
      console.error("StudySprint could not save this workspace.", error);
      setToast("Browser storage is full. Export a backup or remove older entries.");
    }
  }, [sessions, tasks, notes, showSample, weeklyGoal, dailyGoal, dark, examDate, reduceMotion]);

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#13151b" : "#ffecd2");
  }, [dark]);

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => setFocusSeconds(s => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  useEffect(() => {
    if (focusSeconds === 0 && focusRunning) {
      setFocusRunning(false);
      setToast("Focus interval complete. Take a short break.");
    }
  }, [focusSeconds, focusRunning]);

  useEffect(() => {
    if (!trackerRunning) return;
    const id = window.setInterval(() => setTrackerSeconds(s => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [trackerRunning]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSessionModal(false);
        setEditSession(null);
        setTaskModal(false);
        setPromptOpen(false);
        setMobileMore(false);
        setSearchOpen(false);
        setSearch("");
        return;
      }

      const target = event.target;
      const isEditingText =
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPage("log");
        setMobileMore(false);
        setSubjectOpen(null);
        setTopicOpen(null);
        setPromptOpen(false);
        setSearchOpen(true);
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey || isEditingText) return;

      if (event.key === "/") {
        event.preventDefault();
        setPage("log");
        setMobileMore(false);
        setSubjectOpen(null);
        setTopicOpen(null);
        setPromptOpen(false);
        setSearchOpen(true);
        return;
      }

      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        setEditSession(null);
        setSessionModal(true);
        setMobileMore(false);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const weekSessions = useMemo(() => last7Days(sessions), [sessions]);
  const weekMinutes = weekSessions.reduce((sum, s) => sum + s.minutes, 0);
  const weekHours = weekMinutes / 60;
  const activeDays = new Set(weekSessions.map(s => startOfDay(new Date(s.date)).toDateString())).size;
  const averageConfidence = weekSessions.length
    ? weekSessions.reduce((sum, s) => sum + s.confidence, 0) / weekSessions.length
    : 0;

  const studiedDayKeys = new Set(sessions.map(s => startOfDay(new Date(s.date)).getTime()));
  const streakCursor = startOfDay(new Date());
  if (!studiedDayKeys.has(streakCursor.getTime())) streakCursor.setDate(streakCursor.getDate() - 1);
  let currentStreak = 0;
  while (studiedDayKeys.has(streakCursor.getTime())) {
    currentStreak += 1;
    streakCursor.setDate(streakCursor.getDate() - 1);
  }

  const subjectStats = SUBJECTS.map(name => {
    const items = sessions.filter(s => s.subject === name);
    const mins = weekSessions.filter(s => s.subject === name).reduce((sum, s) => sum + s.minutes, 0);
    const confidence = items.length ? items.reduce((sum, s) => sum + s.confidence, 0) / items.length : null;
    const last = items.slice().sort((a, b) => +new Date(b.date) - +new Date(a.date))[0];
    return {
      name,
      minutes: mins,
      total: items.reduce((sum, s) => sum + s.minutes, 0),
      confidence,
      last,
    };
  });

  const weakest = subjectStats
    .filter(s => s.confidence !== null)
    .sort((a, b) => (a.confidence ?? 9) - (b.confidence ?? 9))[0];
  const remaining = Math.max(0, weeklyGoal * 60 - weekMinutes);

  const daysSinceScience = (() => {
    const last = sessions
      .filter(s => s.subject === "Science")
      .sort((a, b) => +new Date(b.date) - +new Date(a.date))[0];
    return last
      ? Math.floor((startOfDay(new Date()).getTime() - startOfDay(new Date(last.date)).getTime()) / 86400000)
      : null;
  })();

  const examCountdownLabel = (() => {
    if (!isValidDateKey(examDate)) return null;
    const [y, m, d] = examDate.split("-").map(Number);
    const target = startOfDay(new Date(y, m - 1, d)).getTime();
    const today = startOfDay(new Date()).getTime();
    const diffDays = Math.round((target - today) / 86400000);
    if (diffDays > 1) return `${diffDays} days to exam`;
    if (diffDays === 1) return "1 day to exam";
    if (diffDays === 0) return "Exam day today";
    return "Exam date passed";
  })();

  const todayTasks = tasks.filter(t => t.due === todayKey());
  const doneTasks = todayTasks.filter(t => t.done).length;
  const allSessions = sessions.slice().sort((a, b) => +new Date(b.date) - +new Date(a.date));
  const filteredSessions = allSessions.filter(
    s =>
      (filterSubject === "All subjects" || s.subject === filterSubject) &&
      `${s.subject} ${s.topic} ${s.mode}`.toLowerCase().includes(search.toLowerCase()),
  );
  const pageName =
    NAV.flatMap(g => g.items).find(i => i.id === page)?.label ?? (page === "focus" ? "Focus Mode" : "Settings");

  const notify = (message: string) => setToast(message);

  const navigate = (next: Page) => {
    if (next === page) {
      setMobileMore(false);
      return;
    }

    const updatePage = () => {
      setPage(next);
      setMobileMore(false);
      setSearchOpen(false);
      setSubjectOpen(null);
      setTopicOpen(null);
      setPromptOpen(false);
    };

    const transitionDocument = document as Document & {
      startViewTransition?: (callback: () => void) => unknown;
    };
    const systemPrefersReducedMotion =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!reduceMotion && !systemPrefersReducedMotion && typeof transitionDocument.startViewTransition === "function") {
      try {
        transitionDocument.startViewTransition(() => flushSync(updatePage));
        return;
      } catch {
        // Fall through to the CSS entrance animation if the browser declines a transition.
      }
    }

    updatePage();
  };

  const openNewSession = () => {
    setEditSession(null);
    setSessionModal(true);
  };

  const saveSession = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const subject = String(form.get("subject") || "");
    const topic = String(form.get("topic") || "").trim();
    const minutes = Number(form.get("minutes"));
    const confidence = Number(form.get("confidence"));
    const date = String(form.get("date") || "");
    const mode = String(form.get("mode") || "Other study") as Mode;

    if (
      !topic ||
      topic.length > 120 ||
      !SUBJECTS.includes(subject) ||
      !MODES.includes(mode) ||
      !Number.isInteger(minutes) ||
      minutes < 1 ||
      minutes > 1440 ||
      !Number.isInteger(confidence) ||
      confidence < 1 ||
      confidence > 5 ||
      !isValidDateKey(date) ||
      date > todayKey()
    ) {
      notify("Check the session details and try again.");
      return;
    }

    const [y, m, d] = date.split("-").map(Number);
    const localNoon = new Date(y, m - 1, d, 12, 0, 0, 0).toISOString();

    const entry: Session = {
      id: editSession?.id ?? makeId(),
      subject,
      topic,
      minutes: Math.round(minutes),
      confidence,
      date: localNoon,
      mode,
    };

    setSessions(current => (editSession ? current.map(s => (s.id === editSession.id ? entry : s)) : [entry, ...current]));
    setSessionModal(false);
    setEditSession(null);
    notify(editSession ? "Study session updated." : "Study session saved.");
  };

  const removeSession = (id: string) => {
    if (!window.confirm("Delete this study session? This cannot be undone.")) return;
    setSessions(current => current.filter(s => s.id !== id));
    notify("Session removed.");
  };

  const saveTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!taskDraft.trim()) return;
    setTasks(current => [
      {
        id: makeId(),
        sample: false,
        title: taskDraft.trim(),
        subject: "General",
        due: todayKey(),
        priority: "Medium",
        done: false,
      },
      ...current,
    ]);
    setTaskDraft("");
    setTaskModal(false);
    notify("Task added to your plan.");
  };

  const toggleTask = (id: string) =>
    setTasks(current => current.map(t => (t.id === id ? { ...t, done: !t.done } : t)));

  const startTracker = () => {
    setTrackerRunning(true);
    notify("Study tracker started.");
  };

  const stopTracker = () => {
    setTrackerRunning(false);
    if (trackerSeconds >= 60) {
      const minutes = Math.max(1, Math.round(trackerSeconds / 60));
      setSessions(current => [
        {
          id: makeId(),
          subject: trackerSubject,
          topic: trackerMode,
          minutes,
          confidence: 3,
          mode: trackerMode,
          date: new Date().toISOString(),
        },
        ...current,
      ]);
      notify("Session saved to your Study Log.");
    } else {
      notify("Tracker stopped. Sessions under one minute were not saved.");
    }
    setTrackerSeconds(0);
  };

  const switchFocusMode = (mode: "Focus" | "Short break" | "Long break") => {
    setFocusMode(mode);
    const mins = mode === "Focus" ? focusLength : mode === "Short break" ? 5 : 15;
    setFocusSeconds(mins * 60);
    setFocusRunning(false);
  };

  const resetFocus = () => {
    setFocusRunning(false);
    setFocusSeconds((focusMode === "Focus" ? focusLength : focusMode === "Short break" ? 5 : 15) * 60);
  };

  const exportData = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      sessions: sessions.filter(s => !s.sample),
      tasks: tasks.filter(t => !t.sample),
      notes,
      preferences: { weeklyGoal, dailyGoal, examDate, dark, reduceMotion },
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "studysprint-backup.json";
    link.click();
    URL.revokeObjectURL(url);
    notify("Your backup file is ready.");
  };

  const importData = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.sessions) || !Array.isArray(parsed.tasks)) {
        throw new Error("Invalid backup format");
      }
      const sessionsAreValid = parsed.sessions.every(
        (s: any) =>
          s &&
          typeof s.subject === "string" &&
          s.subject.trim() &&
          typeof s.topic === "string" &&
          s.topic.trim() &&
          Number.isInteger(Number(s.minutes)) &&
          Number(s.minutes) >= 1 &&
          Number(s.minutes) <= 1440 &&
          Number.isInteger(Number(s.confidence)) &&
          Number(s.confidence) >= 1 &&
          Number(s.confidence) <= 5 &&
          typeof s.date === "string" &&
          !Number.isNaN(Date.parse(s.date)) &&
          isValidDateKey(toLocalDateKey(s.date)) &&
          toLocalDateKey(s.date) <= todayKey() &&
          MODES.includes(s.mode),
      );
      const tasksAreValid = parsed.tasks.every(
        (t: any) =>
          t &&
          typeof t.title === "string" &&
          t.title.trim() &&
          typeof t.subject === "string" &&
          typeof t.due === "string" &&
          isValidDateKey(t.due) &&
          ["High", "Medium", "Low"].includes(t.priority) &&
          typeof t.done === "boolean",
      );
      if (!sessionsAreValid || !tasksAreValid) throw new Error("Invalid records");

      setSessions(
        parsed.sessions.map((s: any) => ({
          id: String(s.id || makeId()),
          subject: s.subject.trim(),
          topic: s.topic.trim(),
          minutes: Number(s.minutes),
          confidence: Number(s.confidence),
          date: s.date,
          mode: s.mode as Mode,
          sample: false,
        })),
      );
      setTasks(
        parsed.tasks.map((t: any) => ({
          ...t,
          id: String(t.id || makeId()),
          title: t.title.trim(),
          sample: false,
        })),
      );
      if (parsed.notes && typeof parsed.notes === "object" && !Array.isArray(parsed.notes)) {
        setNotes(
          Object.fromEntries(
            Object.entries(parsed.notes).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
          ),
        );
      }
      if (parsed.preferences) {
        if (Number.isFinite(Number(parsed.preferences.weeklyGoal))) {
          setWeeklyGoal(Math.min(50, Math.max(1, Number(parsed.preferences.weeklyGoal))));
        }
        if (Number.isFinite(Number(parsed.preferences.dailyGoal))) {
          setDailyGoal(Math.min(360, Math.max(15, Number(parsed.preferences.dailyGoal))));
        }
        if (typeof parsed.preferences.examDate === "string" && isValidDateKey(parsed.preferences.examDate)) {
          setExamDate(parsed.preferences.examDate);
        }
        if (typeof parsed.preferences.dark === "boolean") setDark(parsed.preferences.dark);
        if (typeof parsed.preferences.reduceMotion === "boolean") setReduceMotion(parsed.preferences.reduceMotion);
      }
      setShowSample(false);
      notify("Backup imported.");
    } catch {
      notify("That backup file is invalid or incomplete.");
    }
  };

  const loadPrompt = () => {
    const instruction =
      promptType === "Flashcards"
        ? "Create active-recall flashcards with one precise question and answer per card."
        : promptType === "Practice set"
          ? "Create a progressive practice set with answers and short explanations."
          : promptType === "Board answers"
            ? "Prepare concise examination-style questions and model answers, matching the requested marks."
            : "Explain the topic step by step in student-friendly language, define key terms and give one clear example.";
    setPromptOutput(
      `Act as a precise study tutor.\n\nTopic: ${promptTopic}\n\nTask: ${instruction}\n\nKeep the explanation accurate, structured and focused. Do not invent textbook quotations or syllabus requirements.`,
    );
  };

  const dateDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const chartBars = dateDays.map(d => {
    const mins = weekSessions
      .filter(s => startOfDay(new Date(s.date)).getTime() === startOfDay(d).getTime())
      .reduce((sum, s) => sum + s.minutes, 0);
    return {
      day: d.toLocaleDateString(undefined, { weekday: "short" }),
      mins,
      label: d.toLocaleDateString(undefined, { day: "numeric", month: "short" }),
    };
  });

  const chartMax = Math.max(60, ...chartBars.map(b => b.mins));
  const fmtTimer = (seconds: number) =>
    `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  const activeNoteKey = subjectOpen && topicOpen ? `${subjectOpen}::${topicOpen}` : topicOpen ?? "";
  const activeNoteValue = activeNoteKey ? notes[activeNoteKey] ?? (topicOpen ? notes[topicOpen] ?? "" : "") : "";

  const sidebar = (
    <aside className="ss-sidebar">
      <div className="ss-brand">
        <div className="ss-brand-emblem">
          <StudySprintLogo />
        </div>
        <div className="ss-brand-copy">
          <strong>StudySprint</strong>
          <span>Your study, in focus</span>
        </div>
      </div>

      <nav className="ss-nav" aria-label="Main navigation">
        {NAV.map(group => (
          <div className="ss-nav-group" key={group.group}>
            <div className="ss-nav-label">{group.group}</div>
            {group.items.map(item => (
              <button
                key={item.id}
                className={`ss-nav-item ${page === item.id ? "active" : ""}`}
                onClick={() => navigate(item.id)}
                aria-current={page === item.id ? "page" : undefined}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        ))}

        <div className="ss-nav-group">
          <div className="ss-nav-label">Focus</div>
          <button
            className={`ss-nav-item ${page === "focus" ? "active" : ""}`}
            onClick={() => navigate("focus")}
            aria-current={page === "focus" ? "page" : undefined}
          >
            <Icon name="zap" size={18} />
            <span>Focus Mode</span>
          </button>
        </div>
      </nav>

      <div className="ss-sidebar-bottom">
        <div className="ss-privacy">
          <div className="ss-privacy-icon">
            <Icon name="target" size={16} />
          </div>
          <div>
            <strong>Local workspace</strong>
            <span>Saved privately in browser</span>
          </div>
        </div>
        <button
          className={`ss-nav-item ${page === "settings" ? "active" : ""}`}
          onClick={() => navigate("settings")}
          aria-current={page === "settings" ? "page" : undefined}
        >
          <Icon name="settings" size={18} />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );

  const header = (
    <header className="ss-topbar">
      <div className="ss-topbar-left">
        <div className="ss-mobile-brand">
          <span className="ss-brand-emblem">
            <StudySprintLogo />
          </span>
          <strong>StudySprint</strong>
        </div>
        <div className="ss-breadcrumb">
          <span>Workspace</span>
          <Icon name="chevron" size={14} />
          <strong>{pageName}</strong>
        </div>
      </div>

      <div className="ss-topbar-actions">
        {searchOpen ? (
          <div className="ss-search-open">
            <Icon name="search" size={16} />
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search sessions, topics…"
            />
            <button
              onClick={() => {
                setSearchOpen(false);
                setSearch("");
              }}
              aria-label="Close search"
            >
              <Icon name="close" size={15} />
            </button>
          </div>
        ) : (
          <button
            className="ss-toolbar-button ss-search-trigger"
            title="Search study sessions and topics (Ctrl/⌘ K or /)"
            onClick={() => {
              setSearchOpen(true);
              if (page !== "log") setPage("log");
            }}
          >
            <Icon name="search" size={16} />
            <span>Search</span>
            <kbd>Ctrl/⌘ K</kbd>
          </button>
        )}
        <button className="ss-button primary" onClick={openNewSession} title="Log a session (N)">
          <Icon name="plus" size={15} />
          <span>Log session</span>
        </button>
      </div>
    </header>
  );

  const pageHeading = (eyebrow: string, title: string, subtitle: string, actions?: ReactNode) => (
    <div className="ss-page-heading">
      <div>
        <div className="ss-eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {actions && <div className="ss-heading-actions">{actions}</div>}
    </div>
  );

  const addButton = (
    <button className="ss-button primary" onClick={openNewSession}>
      <Icon name="plus" size={16} /> Log a session
    </button>
  );

  const emptyState = (title: string, copy: string) => (
    <div className="ss-empty">
      <div className="ss-empty-icon">
        <Icon name="bookopen" size={24} />
      </div>
      <strong>{title}</strong>
      <p>{copy}</p>
      <button className="ss-button primary" onClick={openNewSession}>
        <Icon name="plus" size={15} /> Add a session
      </button>
    </div>
  );

  const overview = (
    <div className="ss-page ss-page-enter">
      <section className="ss-hero-banner">
        <svg className="ss-hero-abstract" viewBox="0 0 900 220" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="heroWave1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.26" />
            </linearGradient>
            <linearGradient id="heroWave2" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0.18" />
            </linearGradient>
          </defs>
          <path d="M540 0C620 65 710 110 900 75V0H540Z" fill="url(#heroWave1)" />
          <path d="M460 220C590 155 720 125 900 175V220H460Z" fill="url(#heroWave2)" />
        </svg>

        <div className="ss-hero-left">
          <div className="ss-hero-logo-frame">
            <StudySprintLogo />
          </div>
          <div className="ss-hero-copy">
            <div className="ss-hero-meta">
              <span>{dateHeading()}</span>
              {examCountdownLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <strong>{examCountdownLabel}</strong>
                </>
              )}
            </div>
            <h1>A calm pace builds real momentum.</h1>
            <p>Track focused hours, spot where confidence dips, and choose your next study block with clarity.</p>
          </div>
        </div>

        <div className="ss-hero-actions">
          <button className="ss-button secondary" onClick={openNewSession}>
            <Icon name="plus" size={15} /> Log a session
          </button>
          <button className="ss-button primary" onClick={() => navigate("tracker")}>
            <Icon name="play" size={14} /> Start studying
          </button>
        </div>
      </section>

      {showSample && (
        <div className="ss-sample-banner">
          <strong>Sample workspace</strong>
          <span aria-hidden="true">·</span>
          <span>Fictional records are loaded so the dashboard is useful on first launch.</span>
          <button
            onClick={() => {
              setSessions(s => s.filter(x => !x.sample));
              setTasks(t => t.filter(x => !x.sample));
              setShowSample(false);
              notify("Sample records removed.");
            }}
          >
            Remove sample data
          </button>
        </div>
      )}

      <div className="ss-metric-grid">
        <Card className="ss-metric">
          <div className="ss-metric-top">
            <span>Study time · last 7 days</span>
            <span className="ss-metric-icon blue">
              <Icon name="clock" size={17} />
            </span>
          </div>
          <div className="ss-metric-value">{formatMinutes(weekMinutes)}</div>
          <div className="ss-metric-foot">
            <Progress
              value={weeklyGoal ? (weekMinutes / (weeklyGoal * 60)) * 100 : 0}
              label="Weekly study goal progress"
            />
            <span>{Math.round((weekHours / weeklyGoal) * 100) || 0}% of {weeklyGoal}h goal</span>
          </div>
        </Card>

        <Card className="ss-metric">
          <div className="ss-metric-top">
            <span>Active days</span>
            <span className="ss-metric-icon purple">
              <Icon name="calendarcheck" size={17} />
            </span>
          </div>
          <div className="ss-metric-value">
            {activeDays}
            <small> / 7</small>
          </div>
          <div className="ss-metric-foot">
            <span className="ss-muted">Rolling 7-day cadence</span>
            <div className="ss-week-dots">
              {chartBars.map((b, i) => (
                <i key={i} className={b.mins ? "filled" : ""} />
              ))}
            </div>
          </div>
        </Card>

        <Card className="ss-metric">
          <div className="ss-metric-top">
            <span>Current streak</span>
            <span className="ss-metric-icon orange">
              <Icon name="flame" size={17} />
            </span>
          </div>
          <div className="ss-metric-value">
            {currentStreak}
            <small> days</small>
          </div>
          <div className="ss-metric-foot">
            <span className="ss-positive">
              {currentStreak >= 3 ? "Steady daily rhythm" : "Keep building daily"}
            </span>
          </div>
        </Card>

        <Card className="ss-metric">
          <div className="ss-metric-top">
            <span>Average confidence</span>
            <span className="ss-metric-icon green">
              <Icon name="target" size={17} />
            </span>
          </div>
          <div className="ss-metric-value">
            {weekSessions.length ? averageConfidence.toFixed(1) : "—"}
            <small> / 5</small>
          </div>
          <div className="ss-metric-foot">
            <span className="ss-muted">From session reflections</span>
          </div>
        </Card>
      </div>

      <div className="ss-dashboard-grid">
        <Card className="ss-activity-card">
          <div className="ss-card-head">
            <div>
              <h3>Study activity</h3>
              <p>Your minutes across the rolling 7 days</p>
            </div>
            <span className="ss-meta-inline">Last 7 days</span>
          </div>
          <div className="ss-chart">
            <div className="ss-chart-y">
              <span>{Math.round(chartMax / 60)}h</span>
              <span>{Math.round((chartMax * 2) / 180)}h</span>
              <span>{Math.round(chartMax / 180)}h</span>
              <span>0</span>
            </div>
            <div className="ss-chart-plot">
              {[180, 120, 60, 0].map(n => (
                <div className="ss-chart-guide" key={n} />
              ))}
              {chartBars.map((bar, i) => (
                <div className="ss-chart-column" key={i}>
                  <div className="ss-chart-bar-wrap">
                    <div
                      className={`ss-chart-bar ${i === 6 ? "today" : ""}`}
                      style={{ height: `${Math.max(bar.mins ? 8 : 3, (bar.mins / chartMax) * 100)}%` }}
                      title={`${bar.label} · ${formatMinutes(bar.mins)}`}
                    />
                  </div>
                  <span>{bar.day}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="ss-chart-legend">
            Daily study minutes
            <span>{formatMinutes(weekMinutes)} total</span>
          </div>
        </Card>

        <Card className="ss-subject-card">
          <div className="ss-card-head">
            <div>
              <h3>Time by subject</h3>
              <p>Where your study time goes</p>
            </div>
            <button className="ss-text-button" onClick={() => navigate("insights")}>
              View insights <Icon name="arrow" size={14} />
            </button>
          </div>
          <div className="ss-subject-bars">
            {subjectStats
              .filter(s => s.minutes > 0)
              .sort((a, b) => b.minutes - a.minutes)
              .slice(0, 5)
              .map((s, i) => (
                <div className="ss-subject-bar" key={s.name}>
                  <div className="ss-subject-bar-label">
                    <span>
                      <i className={`ss-subject-dot dot-${i % 5}`} />
                      {s.name}
                    </span>
                    <strong>{formatMinutes(s.minutes)}</strong>
                  </div>
                  <Progress
                    value={weekMinutes ? (s.minutes / weekMinutes) * 100 : 0}
                    color={`tone-${i % 5}`}
                    label={`${s.name} share of study time`}
                  />
                </div>
              ))}
            {weekSessions.length === 0 && (
              <p className="ss-muted">Your subject breakdown will appear here once sessions are logged.</p>
            )}
          </div>
        </Card>

        <Card className="ss-recommendation">
          <div className="ss-card-head">
            <div>
              <h3>Your next step</h3>
              <p>Suggested from your study history</p>
            </div>
            <span className="ss-meta-inline">Priority focus</span>
          </div>
          <div className="ss-next-card">
            <div className="ss-next-icon">
              <Icon name="book" size={20} />
            </div>
            <div className="ss-next-copy">
              <strong>{weakest ? `Revisit ${weakest.name}` : "Start with one small session"}</strong>
              <p>
                {weakest
                  ? `Average confidence here is ${weakest.confidence?.toFixed(1)} / 5. A short revision block can reinforce it.`
                  : "Record a few sessions to unlock subject-specific suggestions."}
              </p>
              <button className="ss-inline-link" onClick={() => navigate("space")}>
                Open Study Space <Icon name="arrow" size={14} />
              </button>
            </div>
          </div>
          <div className="ss-plan-shortcut">
            <div>
              <strong>Today's plan</strong>
              <span>
                {doneTasks} of {todayTasks.length} tasks completed
              </span>
            </div>
            <button onClick={() => navigate("plan")}>
              View plan <Icon name="arrow" size={14} />
            </button>
          </div>
        </Card>

        <Card className="ss-recent-card">
          <div className="ss-card-head">
            <div>
              <h3>Recent sessions</h3>
              <p>Your latest study activity</p>
            </div>
            <button className="ss-text-button" onClick={() => navigate("log")}>
              View all <Icon name="arrow" size={14} />
            </button>
          </div>
          <div className="ss-session-list">
            {allSessions.slice(0, 4).map(s => (
              <div className="ss-session-row" key={s.id}>
                <div className={`ss-subject-avatar subject-${Math.max(0, SUBJECTS.indexOf(s.subject)) % 5}`}>
                  {s.subject[0]}
                </div>
                <div className="ss-session-info">
                  <strong>{s.subject}</strong>
                  <span>
                    {s.topic} · {prettyDate(s.date)}
                  </span>
                </div>
                <div className="ss-session-duration">{formatMinutes(s.minutes)}</div>
              </div>
            ))}
            {allSessions.length === 0 && <p className="ss-muted">No sessions yet. Your next one starts here.</p>}
          </div>
        </Card>
      </div>

      {(daysSinceScience === null || daysSinceScience >= 3) && (
        <div className="ss-alert-strip">
          <div>
            <span className="ss-alert-icon">
              <Icon name="bell" size={17} />
            </span>
            <div>
              <strong>Science revision reminder</strong>
              <p>
                {daysSinceScience === null
                  ? "No Science session is recorded yet. Add a revision session to get started."
                  : `You haven't studied Science for ${daysSinceScience} days. Time to revise it!`}
              </p>
            </div>
          </div>
          <button onClick={() => navigate("plan")}>
            Plan a session <Icon name="arrow" size={14} />
          </button>
        </div>
      )}

      {remaining > 0 && (
        <div className="ss-alert-strip">
          <div>
            <span className="ss-alert-icon">
              <Icon name="target" size={17} />
            </span>
            <div>
              <strong>Weekly goal reminder</strong>
              <p>
                You're {formatMinutes(remaining)} short of this week's {weeklyGoal}h target.
              </p>
            </div>
          </div>
          <button onClick={() => navigate("tracker")}>
            Start studying <Icon name="arrow" size={14} />
          </button>
        </div>
      )}
    </div>
  );

  const studySpace = (
    <div className="ss-page ss-page-enter">
      {pageHeading(
        "Your learning map",
        subjectOpen ? subjectOpen : "Study Space",
        subjectOpen
          ? "Move from a subject into its chapters and topic notes."
          : "Organise your learning from subject to chapter to topic.",
        <>
          <button
            className="ss-button secondary"
            onClick={() => {
              setPromptOpen(v => !v);
              setSubjectOpen(null);
            }}
          >
            <Icon name="spark" size={15} /> Prompt Studio
          </button>
          <button className="ss-button primary" onClick={openNewSession}>
            <Icon name="plus" size={15} /> Log a session
          </button>
        </>,
      )}

      <div className="ss-space-toolbar">
        <div className="ss-segment">
          <button
            className={!subjectOpen ? "selected" : ""}
            onClick={() => {
              setSubjectOpen(null);
              setTopicOpen(null);
            }}
          >
            Subjects
          </button>
          <button
            className={subjectOpen ? "selected" : ""}
            onClick={() => {
              if (!subjectOpen) setSubjectOpen("Mathematics");
            }}
          >
            Chapters & topics
          </button>
        </div>
        <span className="ss-muted">{subjectOpen ? `Study Space / ${subjectOpen}` : `${SUBJECTS.length} subjects`}</span>
      </div>

      {promptOpen ? (
        <Card className="ss-prompt-studio">
          <div className="ss-card-head">
            <div>
              <h3>Prompt Studio</h3>
              <p>Prepare a focused prompt for your study tool of choice.</p>
            </div>
            <button className="ss-icon-button" onClick={() => setPromptOpen(false)} aria-label="Close Prompt Studio">
              <Icon name="close" />
            </button>
          </div>
          <div className="ss-form-grid">
            <label>
              Chapter or topic
              <input value={promptTopic} onChange={e => setPromptTopic(e.target.value)} placeholder="Enter a topic" />
            </label>
            <label>
              Prompt type
              <select value={promptType} onChange={e => setPromptType(e.target.value)}>
                <option>Explain</option>
                <option>Summary</option>
                <option>Flashcards</option>
                <option>Practice set</option>
                <option>Board answers</option>
                <option>Revision checklist</option>
              </select>
            </label>
          </div>
          <button className="ss-button primary" onClick={loadPrompt}>
            <Icon name="spark" size={15} /> Generate prompt
          </button>
          {promptOutput && (
            <div className="ss-prompt-output">
              <textarea readOnly value={promptOutput} />
              <button
                className="ss-button secondary"
                onClick={() => {
                  navigator.clipboard?.writeText(promptOutput);
                  notify("Prompt copied.");
                }}
              >
                <Icon name="copy" size={14} /> Copy prompt
              </button>
            </div>
          )}
        </Card>
      ) : subjectOpen ? (
        <div className="ss-subject-detail">
          <button
            className="ss-back-link"
            onClick={() => {
              setSubjectOpen(null);
              setTopicOpen(null);
            }}
          >
            ‹ All subjects
          </button>
          <Card className="ss-subject-intro">
            <div className="ss-subject-detail-mark">{subjectOpen[0]}</div>
            <div>
              <div className="ss-eyebrow">Subject workspace</div>
              <h3>{subjectOpen}</h3>
              <p>Keep chapter notes, topics, and revision sessions together.</p>
            </div>
            <button className="ss-button primary" onClick={openNewSession}>
              <Icon name="plus" size={14} /> Study this subject
            </button>
          </Card>

          <div className="ss-content-grid">
            <Card>
              <div className="ss-card-head">
                <div>
                  <h3>Chapters</h3>
                  <p>Choose a chapter to explore its topics</p>
                </div>
                <span className="ss-meta-inline">Starter structure</span>
              </div>
              {["Introduction & fundamentals", "Core concepts", "Applications and practice"].map((chapter, i) => (
                <button
                  className={`ss-chapter-row ${topicOpen === `chapter-${i}` ? "active" : ""}`}
                  key={chapter}
                  onClick={() => setTopicOpen(`chapter-${i}`)}
                >
                  <span className="ss-chapter-number">{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <strong>{chapter}</strong>
                    <small>{i === 0 ? "4 topics" : i === 1 ? "6 topics" : "3 topics"}</small>
                  </span>
                  <Icon name="chevron" size={15} />
                </button>
              ))}
            </Card>

            <Card>
              <div className="ss-card-head">
                <div>
                  <h3>{topicOpen ? "Topics in this chapter" : "Recent topics"}</h3>
                  <p>Open a topic to add or revise notes</p>
                </div>
              </div>
              {["Key definitions", "Worked examples", "Practice questions", "Quick recap"].map((topic, i) => (
                <button className="ss-topic-row" key={topic} onClick={() => setTopicOpen(`topic-${topic}`)}>
                  <span className="ss-topic-icon">
                    <Icon name="note" size={15} />
                  </span>
                  <span>
                    <strong>{topic}</strong>
                    <small>{i === 0 ? "Last opened today" : "Ready to review"}</small>
                  </span>
                  <Icon name="chevron" size={15} />
                </button>
              ))}
            </Card>
          </div>

          {topicOpen?.startsWith("topic-") && (
            <Card className="ss-notes-card">
              <div className="ss-card-head">
                <div>
                  <h3>
                    {subjectOpen} · {topicOpen.replace("topic-", "")}
                  </h3>
                  <p>Personal notes, saved in your Study Space</p>
                </div>
                <span className="ss-meta-inline">Local note</span>
              </div>
              <textarea
                value={activeNoteValue}
                onChange={e => setNotes(n => ({ ...n, [activeNoteKey]: e.target.value }))}
                placeholder="Write your key points, definitions and examples here…"
              />
              <div className="ss-note-footer">
                <span className="ss-muted">Autosaved on this device</span>
                <button className="ss-button primary" onClick={() => notify("Note saved on this device.")}>
                  Done
                </button>
              </div>
            </Card>
          )}
        </div>
      ) : (
        <div className="ss-subject-grid">
          {SUBJECTS.map((name, i) => {
            const stat = subjectStats.find(s => s.name === name);
            return (
              <button className="ss-subject-tile" key={name} onClick={() => setSubjectOpen(name)}>
                <div className={`ss-subject-tile-icon tile-${i % 5}`}>{name[0]}</div>
                <div className="ss-subject-tile-copy">
                  <strong>{name}</strong>
                  <span>
                    {(i % 3) + 3} chapters · {(i % 4) + 5} topics
                  </span>
                  <div className="ss-tile-progress">
                    <Progress
                      value={stat?.total ? Math.min(100, (stat.total / 240) * 100) : 0}
                      color={`tone-${i % 5}`}
                      label={`${name} study progress`}
                    />
                  </div>
                  <small>{stat?.total ? `${formatMinutes(stat.total)} studied` : "No recorded sessions"}</small>
                </div>
                <Icon name="chevron" size={16} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  const dailyPlan = (
    <div className="ss-page ss-page-enter">
      {pageHeading(
        "Your day, in view",
        "Daily Plan",
        "A clear list of the study actions you want to finish today.",
        <button className="ss-button primary" onClick={() => setTaskModal(true)}>
          <Icon name="plus" size={15} /> Add task
        </button>,
      )}

      <Card className="ss-plan-progress">
        <div>
          <div className="ss-eyebrow">Today's progress</div>
          <strong>
            {doneTasks} <small>of {todayTasks.length} tasks done</small>
          </strong>
        </div>
        <div className="ss-plan-progress-right">
          <span>{todayTasks.length ? Math.round((doneTasks / todayTasks.length) * 100) : 0}%</span>
          <Progress
            value={todayTasks.length ? (doneTasks / todayTasks.length) * 100 : 0}
            label="Today's task completion"
          />
        </div>
      </Card>

      <div className="ss-plan-columns">
        <div>
          <SectionTitle title="Today's tasks" subtitle="Check off each task as you complete it." />
          <Card className="ss-task-card">
            {todayTasks.length
              ? todayTasks.map(t => (
                  <div className={`ss-task-row ${t.done ? "completed" : ""}`} key={t.id}>
                    <button
                      className="ss-check-control"
                      onClick={() => toggleTask(t.id)}
                      aria-label={t.done ? "Mark incomplete" : "Mark complete"}
                    >
                      {t.done && <Icon name="check" size={13} />}
                    </button>
                    <div className="ss-task-main">
                      <strong>{t.title}</strong>
                      <span>{t.subject} · Due today</span>
                    </div>
                    <span className={`ss-priority-label ${t.priority.toLowerCase()}`}>{t.priority}</span>
                    <button
                      className="ss-icon-button danger"
                      onClick={() => setTasks(v => v.filter(x => x.id !== t.id))}
                      aria-label="Delete task"
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                ))
              : emptyState("Your plan is clear", "Add a small task to give your next study session direction.")}
            <button className="ss-add-task-line" onClick={() => setTaskModal(true)}>
              <Icon name="plus" size={15} /> Add another task
            </button>
          </Card>
        </div>

        <div>
          <SectionTitle title="A gentle plan" subtitle="Make room for focus and breaks." />
          <Card className="ss-routine-card">
            <div className="ss-routine-item">
              <i className="ss-routine-dot blue-dot" />
              <div>
                <strong>Focus block</strong>
                <span>25–50 minutes · One topic</span>
              </div>
              <button onClick={() => navigate("focus")}>
                Start <Icon name="arrow" size={13} />
              </button>
            </div>
            <div className="ss-routine-item">
              <i className="ss-routine-dot green-dot" />
              <div>
                <strong>Short reset</strong>
                <span>5 minutes · Step away</span>
              </div>
            </div>
            <div className="ss-routine-item">
              <i className="ss-routine-dot orange-dot" />
              <div>
                <strong>Review and record</strong>
                <span>2 minutes · Confidence check</span>
              </div>
            </div>
            <div className="ss-routine-note">
              <Icon name="spark" size={15} /> A consistent rhythm matters more than a perfect schedule.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );

  const tracker = (
    <div className="ss-page ss-page-enter">
      {pageHeading(
        "Live study session",
        "Study Tracker",
        "Choose a mode, start the clock and save your work when you're finished.",
        <span className="ss-meta-inline">{trackerRunning ? "Session in progress" : "Ready to track"}</span>,
      )}

      <div className="ss-tracker-layout">
        <Card className="ss-tracker-main">
          <div className="ss-tracker-top">
            <span className={`ss-live-label ${trackerRunning ? "running" : ""}`}>
              {trackerRunning ? "Tracking now" : "Ready when you are"}
            </span>
            <span className="ss-muted">{trackerMode}</span>
          </div>
          <div className="ss-live-clock">
            {String(Math.floor(trackerSeconds / 3600)).padStart(2, "0")}:
            {String(Math.floor((trackerSeconds % 3600) / 60)).padStart(2, "0")}:
            {String(trackerSeconds % 60).padStart(2, "0")}
          </div>
          <p className="ss-tracker-caption">
            {trackerRunning
              ? "Stay with one task. Your time is being counted."
              : "Every focused minute adds to your learning history."}
          </p>
          <div className="ss-tracker-controls">
            {trackerRunning ? (
              <>
                <button className="ss-button secondary large" onClick={() => setTrackerRunning(false)}>
                  <Icon name="pause" size={16} /> Pause
                </button>
                <button className="ss-button primary large" onClick={stopTracker}>
                  <Icon name="stop" size={14} /> Finish & save
                </button>
              </>
            ) : (
              <>
                <button className="ss-button primary large" onClick={startTracker}>
                  <Icon name="play" size={14} /> {trackerSeconds ? "Resume session" : "Start session"}
                </button>
                {trackerSeconds > 0 && (
                  <button
                    className="ss-button secondary"
                    onClick={() => {
                      setTrackerSeconds(0);
                      notify("Tracker reset.");
                    }}
                  >
                    <Icon name="refresh" size={15} /> Reset
                  </button>
                )}
              </>
            )}
          </div>
          <div className="ss-tracker-divider" />
          <div className="ss-form-grid">
            <label>
              Subject
              <select value={trackerSubject} onChange={e => setTrackerSubject(e.target.value)}>
                {SUBJECTS.map(s => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Study mode
              <select value={trackerMode} onChange={e => setTrackerMode(e.target.value as Mode)}>
                {MODES.map(m => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          </div>
        </Card>

        <Card className="ss-mode-card">
          <div className="ss-card-head">
            <div>
              <h3>Choose a study mode</h3>
              <p>Match the timer to your task.</p>
            </div>
          </div>
          <div className="ss-mode-list">
            {MODES.map((m, i) => (
              <button key={m} className={trackerMode === m ? "selected" : ""} onClick={() => setTrackerMode(m)}>
                <span className={`ss-mode-icon mode-${i % 6}`}>
                  <Icon
                    name={
                      (
                        [
                          "zap",
                          "keyboard",
                          "refresh",
                          "bookopen",
                          "note",
                          "play",
                          "graduation",
                          "target",
                          "calendar",
                          "search",
                          "code",
                          "book",
                          "dots",
                        ] as IconName[]
                      )[i] || "book"
                    }
                    size={15}
                  />
                </span>
                {m}
                {trackerMode === m && <Icon name="check" size={14} />}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );

  const studyLog = (
    <div className="ss-page ss-page-enter">
      {pageHeading("Your study history", "Study Log", "Review, search and manage every recorded session.", addButton)}

      <Card className="ss-log-card">
        <div className="ss-log-toolbar">
          <div className="ss-search-field">
            <Icon name="search" size={16} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search subject, topic or study mode"
            />
          </div>
          <div className="ss-filter-field">
            <Icon name="filter" size={15} />
            <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)}>
              <option>All subjects</option>
              {SUBJECTS.map(s => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <span className="ss-muted">{filteredSessions.length} entries</span>
        </div>

        <div className="ss-log-table">
          <div className="ss-log-head">
            <span>Subject & topic</span>
            <span>Date</span>
            <span>Time</span>
            <span>Confidence</span>
            <span />
          </div>
          {filteredSessions.map(s => (
            <div className="ss-log-row" key={s.id}>
              <div className="ss-log-subject">
                <span className={`ss-subject-avatar subject-${Math.max(0, SUBJECTS.indexOf(s.subject)) % 5}`}>
                  {s.subject[0]}
                </span>
                <div>
                  <strong>{s.subject}</strong>
                  <small>
                    {s.topic} · {s.mode}
                  </small>
                </div>
              </div>
              <span>{prettyDate(s.date)}</span>
              <strong>{formatMinutes(s.minutes)}</strong>
              <span className="ss-confidence" aria-label={`Confidence ${s.confidence} out of 5`}>
                {[1, 2, 3, 4, 5].map(n => (
                  <i key={n} className={n <= s.confidence ? "filled" : ""} />
                ))}
              </span>
              <div className="ss-log-actions">
                <button
                  className="ss-icon-button"
                  onClick={() => {
                    setEditSession(s);
                    setSessionModal(true);
                  }}
                  aria-label="Edit session"
                >
                  <Icon name="edit" size={15} />
                </button>
                <button
                  className="ss-icon-button danger"
                  onClick={() => removeSession(s.id)}
                  aria-label="Delete session"
                >
                  <Icon name="trash" size={15} />
                </button>
              </div>
            </div>
          ))}
          {filteredSessions.length === 0 && (
            <div className="ss-log-empty">No matching sessions. Try another search or log a new session.</div>
          )}
        </div>
      </Card>
    </div>
  );

  const goals = (
    <div className="ss-page ss-page-enter">
      {pageHeading(
        "Consistency over intensity",
        "Goals & Streaks",
        "Set a realistic target and see how your study rhythm is building.",
        <span className="ss-meta-inline">Rolling 7 days</span>,
      )}

      <div className="ss-goal-grid">
        <Card className="ss-goal-hero">
          <div className="ss-eyebrow">Weekly study goal</div>
          <div className="ss-goal-hero-value">
            {formatMinutes(weekMinutes)}
            <span> / {weeklyGoal}h</span>
          </div>
          <Progress
            value={(weekMinutes / (weeklyGoal * 60)) * 100}
            label="Weekly study goal progress"
          />
          <div className="ss-goal-hero-foot">
            <span>{formatMinutes(Math.max(0, weeklyGoal * 60 - weekMinutes))} remaining</span>
            <strong>{Math.round((weekMinutes / (weeklyGoal * 60)) * 100)}%</strong>
          </div>
        </Card>

        <Card className="ss-goal-control">
          <div className="ss-card-head">
            <div>
              <h3>Weekly target</h3>
              <p>Choose a goal that fits your week.</p>
            </div>
            <span className="ss-metric-icon blue">
              <Icon name="target" size={17} />
            </span>
          </div>
          <div className="ss-stepper">
            <button onClick={() => setWeeklyGoal(g => Math.max(1, g - 1))} aria-label="Decrease weekly goal">
              −
            </button>
            <strong>
              {weeklyGoal}
              <small> hours</small>
            </strong>
            <button onClick={() => setWeeklyGoal(g => Math.min(50, g + 1))} aria-label="Increase weekly goal">
              +
            </button>
          </div>
          <div className="ss-muted">You can change this target at any time.</div>
        </Card>

        <Card className="ss-goal-control">
          <div className="ss-card-head">
            <div>
              <h3>Daily target</h3>
              <p>Small daily steps make a difference.</p>
            </div>
            <span className="ss-metric-icon green">
              <Icon name="calendar" size={17} />
            </span>
          </div>
          <div className="ss-stepper">
            <button onClick={() => setDailyGoal(g => Math.max(15, g - 15))} aria-label="Decrease daily goal">
              −
            </button>
            <strong>
              {dailyGoal}
              <small> min</small>
            </strong>
            <button onClick={() => setDailyGoal(g => Math.min(360, g + 15))} aria-label="Increase daily goal">
              +
            </button>
          </div>
          <div className="ss-muted">A daily target of {formatMinutes(dailyGoal)}.</div>
        </Card>
      </div>

      <div className="ss-goal-bottom">
        <Card>
          <div className="ss-card-head">
            <div>
              <h3>Consistency map</h3>
              <p>Your last 35 days of recorded activity</p>
            </div>
            <span className="ss-heat-legend">
              Less <i className="ss-heat h0" /> <i className="ss-heat h1" /> <i className="ss-heat h2" />{" "}
              <i className="ss-heat h3" /> More
            </span>
          </div>
          <div className="ss-heatmap">
            {Array.from({ length: 35 }, (_, i) => {
              const d = new Date();
              d.setDate(d.getDate() - (34 - i));
              const count = sessions
                .filter(s => startOfDay(new Date(s.date)).getTime() === startOfDay(d).getTime())
                .reduce((sum, s) => sum + s.minutes, 0);
              return (
                <span
                  title={`${d.toDateString()} · ${formatMinutes(count)}`}
                  key={i}
                  className={`ss-heat h${count === 0 ? 0 : count < 30 ? 1 : count < 60 ? 2 : 3}`}
                />
              );
            })}
          </div>
          <div className="ss-week-labels">
            <span>5 weeks ago</span>
            <span>This week</span>
          </div>
        </Card>

        <Card>
          <div className="ss-card-head">
            <div>
              <h3>Milestones</h3>
              <p>Earned from your recorded study sessions</p>
            </div>
            <Icon name="flame" size={18} />
          </div>
          <div className={`ss-milestone ${sessions.length ? "" : "locked"}`}>
            <span className="ss-milestone-icon">
              <Icon name="check" size={16} />
            </span>
            <div>
              <strong>First steps</strong>
              <small>Recorded your first study session</small>
            </div>
            <span className={sessions.length ? "ss-earned" : ""}>{sessions.length ? "Earned" : "Locked"}</span>
          </div>
          <div className={`ss-milestone ${currentStreak >= 3 ? "" : "locked"}`}>
            <span className="ss-milestone-icon">
              <Icon name="flame" size={16} />
            </span>
            <div>
              <strong>Three-day rhythm</strong>
              <small>Studied on three consecutive days</small>
            </div>
            <span className={currentStreak >= 3 ? "ss-earned" : ""}>{currentStreak >= 3 ? "Earned" : "Locked"}</span>
          </div>
          <div className={`ss-milestone ${weekMinutes >= weeklyGoal * 60 ? "" : "locked"}`}>
            <span className="ss-milestone-icon">
              <Icon name="target" size={16} />
            </span>
            <div>
              <strong>Week in focus</strong>
              <small>Reach your weekly goal</small>
            </div>
            <span className={weekMinutes >= weeklyGoal * 60 ? "ss-earned" : ""}>
              {weekMinutes >= weeklyGoal * 60 ? "Earned" : "Locked"}
            </span>
          </div>
        </Card>
      </div>
    </div>
  );

  const insights = (
    <div className="ss-page ss-page-enter">
      {pageHeading(
        "Understand your rhythm",
        "Insights",
        "Use your study history to decide what deserves attention next.",
        <span className="ss-meta-inline">Based on recorded data</span>,
      )}

      <div className="ss-insight-grid">
        <Card className="ss-insight-hero">
          <div className="ss-eyebrow">Revision radar</div>
          <h3>{weakest ? `${weakest.name} could use another look.` : "Your learning map is taking shape."}</h3>
          <p>
            {weakest
              ? `The average confidence recorded for this subject is ${weakest.confidence?.toFixed(1)} out of 5.`
              : "Record confidence ratings to see where revision may help."}
          </p>
          <button className="ss-button primary" onClick={() => navigate("space")}>
            Open Study Space <Icon name="arrow" size={14} />
          </button>
          <svg className="ss-radar-art" viewBox="0 0 220 220" fill="none" aria-hidden="true">
            <circle cx="130" cy="130" r="82" stroke="rgba(20, 110, 245, 0.22)" strokeWidth="1.5" />
            <circle cx="130" cy="130" r="56" stroke="rgba(217, 145, 0, 0.26)" strokeWidth="1.5" strokeDasharray="5 5" />
            <circle cx="130" cy="130" r="30" stroke="rgba(20, 110, 245, 0.28)" strokeWidth="1.5" />
            <path d="M130 48A82 82 0 0 1 212 130" stroke="#146EF5" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
            <circle cx="130" cy="130" r="7" fill="#146EF5" />
          </svg>
        </Card>

        <Card>
          <div className="ss-card-head">
            <div>
              <h3>Confidence by subject</h3>
              <p>Average reflection score · 1 to 5</p>
            </div>
          </div>
          <div className="ss-confidence-list">
            {subjectStats
              .filter(s => s.confidence !== null)
              .sort((a, b) => (a.confidence ?? 0) - (b.confidence ?? 0))
              .map((s, i) => (
                <div key={s.name}>
                  <div className="ss-subject-bar-label">
                    <span>{s.name}</span>
                    <strong>{s.confidence?.toFixed(1)} / 5</strong>
                  </div>
                  <Progress
                    value={(s.confidence ?? 0) * 20}
                    color={`tone-${i % 5}`}
                    label={`${s.name} average confidence`}
                  />
                </div>
              ))}
          </div>
        </Card>

        <Card>
          <div className="ss-card-head">
            <div>
              <h3>Study distribution</h3>
              <p>Minutes by subject · last 7 days</p>
            </div>
          </div>
          <div className="ss-distribution">
            {subjectStats
              .filter(s => s.minutes > 0)
              .sort((a, b) => b.minutes - a.minutes)
              .map((s, i) => (
                <div key={s.name}>
                  <i className={`ss-subject-dot dot-${i % 5}`} />
                  <span>{s.name}</span>
                  <strong>{formatMinutes(s.minutes)}</strong>
                </div>
              ))}
          </div>
        </Card>

        <Card>
          <div className="ss-card-head">
            <div>
              <h3>Study patterns</h3>
              <p>Where your week went</p>
            </div>
          </div>
          <div className="ss-pattern-stats">
            <div>
              <span>Sessions logged</span>
              <strong>{weekSessions.length}</strong>
            </div>
            <div>
              <span>Average session</span>
              <strong>{weekSessions.length ? formatMinutes(Math.round(weekMinutes / weekSessions.length)) : "—"}</strong>
            </div>
            <div>
              <span>Most studied subject</span>
              <strong>
                {subjectStats.slice().sort((a, b) => b.minutes - a.minutes)[0]?.minutes
                  ? subjectStats.slice().sort((a, b) => b.minutes - a.minutes)[0].name
                  : "—"}
              </strong>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  const focus = (
    <div className="ss-page ss-page-enter">
      {pageHeading("Make space for one thing", "Focus Mode", "A quiet timer for focused study and intentional breaks.")}

      <div className="ss-focus-layout">
        <Card className="ss-focus-card">
          <div className="ss-segment ss-focus-segment">
            <button className={focusMode === "Focus" ? "selected" : ""} onClick={() => switchFocusMode("Focus")}>
              Focus
            </button>
            <button
              className={focusMode === "Short break" ? "selected" : ""}
              onClick={() => switchFocusMode("Short break")}
            >
              Short break
            </button>
            <button
              className={focusMode === "Long break" ? "selected" : ""}
              onClick={() => switchFocusMode("Long break")}
            >
              Long break
            </button>
          </div>

          <div
            className={`ss-timer-ring ${focusRunning ? "running" : ""}`}
            style={
              {
                "--timer-progress": `${
                  (1 -
                    focusSeconds /
                      ((focusMode === "Focus" ? focusLength : focusMode === "Short break" ? 5 : 15) * 60)) *
                  100
                }%`,
              } as React.CSSProperties
            }
          >
            <div>
              <strong>{fmtTimer(focusSeconds)}</strong>
              <span>{focusRunning ? "In session" : focusMode}</span>
            </div>
          </div>

          <div className="ss-focus-controls">
            {focusRunning ? (
              <button className="ss-button primary large" onClick={() => setFocusRunning(false)}>
                <Icon name="pause" size={15} /> Pause
              </button>
            ) : (
              <button
                className="ss-button primary large"
                onClick={() => {
                  if (focusSeconds === 0) resetFocus();
                  setFocusRunning(true);
                }}
              >
                <Icon name="play" size={14} /> {focusSeconds === 0 ? "Start again" : "Start focus"}
              </button>
            )}
            <button className="ss-button secondary" onClick={resetFocus}>
              <Icon name="refresh" size={15} /> Reset
            </button>
          </div>

          <div className="ss-focus-duration">
            <span>Duration</span>
            {[15, 25, 45, 60].map(n => (
              <button
                key={n}
                className={focusLength === n ? "selected" : ""}
                onClick={() => {
                  setFocusLength(n);
                  if (focusMode === "Focus") {
                    setFocusRunning(false);
                    setFocusSeconds(n * 60);
                  }
                }}
              >
                {n}m
              </button>
            ))}
          </div>
        </Card>

        <div className="ss-focus-side">
          <Card>
            <div className="ss-card-head">
              <div>
                <h3>Keep it simple</h3>
                <p>A few small habits for a focused block.</p>
              </div>
              <span className="ss-metric-icon green">
                <Icon name="spark" size={16} />
              </span>
            </div>
            <div className="ss-focus-tip">
              <span>01</span>
              <div>
                <strong>Pick one outcome</strong>
                <p>Know what you want to finish before the timer starts.</p>
              </div>
            </div>
            <div className="ss-focus-tip">
              <span>02</span>
              <div>
                <strong>Keep distractions away</strong>
                <p>Give your attention one place to land.</p>
              </div>
            </div>
            <div className="ss-focus-tip">
              <span>03</span>
              <div>
                <strong>Reflect before moving on</strong>
                <p>Record what you studied and how confident you feel.</p>
              </div>
            </div>
          </Card>

          <Card className="ss-focus-next">
            <div className="ss-eyebrow">Ready to record?</div>
            <h3>Turn focus into progress.</h3>
            <p>When you're done, save the session with its subject and confidence rating.</p>
            <button className="ss-button secondary" onClick={openNewSession}>
              Log a study session <Icon name="arrow" size={14} />
            </button>
          </Card>
        </div>
      </div>
    </div>
  );

  const settings = (
    <div className="ss-page ss-page-enter">
      {pageHeading("Make it yours", "Settings", "Adjust your workspace and manage your locally stored data.")}

      <div className="ss-settings-grid">
        <Card>
          <div className="ss-card-head">
            <div>
              <h3>Appearance</h3>
              <p>Choose the look that feels comfortable.</p>
            </div>
          </div>
          <div className="ss-setting-row">
            <div>
              <strong>Dark appearance</strong>
              <span>Use darker surfaces throughout the workspace.</span>
            </div>
            <button
              className={`ss-switch ${dark ? "on" : ""}`}
              onClick={() => setDark(v => !v)}
              aria-pressed={dark}
              aria-label="Toggle dark appearance"
            >
              <i />
            </button>
          </div>
          <div className="ss-setting-row">
            <div>
              <strong>Reduce motion</strong>
              <span>Turn off non-essential movement. System settings are always respected.</span>
            </div>
            <button
              className={`ss-switch ${reduceMotion ? "on" : ""}`}
              onClick={() => setReduceMotion(value => !value)}
              aria-pressed={reduceMotion}
              aria-label="Toggle reduced motion"
              title={reduceMotion ? "Enable animations" : "Reduce animations"}
            >
              <i />
            </button>
          </div>
        </Card>

        <Card>
          <div className="ss-card-head">
            <div>
              <h3>Study goals</h3>
              <p>These targets also update your dashboard.</p>
            </div>
          </div>
          <div className="ss-setting-row">
            <div>
              <strong>Weekly study goal</strong>
              <span>Hours per rolling 7-day period</span>
            </div>
            <input
              className="ss-small-number"
              type="number"
              min="1"
              max="50"
              value={weeklyGoal}
              onChange={e => setWeeklyGoal(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
            />
          </div>
          <div className="ss-setting-row">
            <div>
              <strong>Daily target</strong>
              <span>Minutes of study each day</span>
            </div>
            <input
              className="ss-small-number"
              type="number"
              min="15"
              max="360"
              step="15"
              value={dailyGoal}
              onChange={e => setDailyGoal(Math.max(15, Math.min(360, Number(e.target.value) || 15)))}
            />
          </div>
          <div className="ss-setting-row">
            <div>
              <strong>Exam date</strong>
              <span>Shown as a countdown on your overview.</span>
            </div>
            <input
              className="ss-date-input"
              type="date"
              value={examDate}
              onChange={e => setExamDate(e.target.value)}
            />
          </div>
        </Card>

        <Card>
          <div className="ss-card-head">
            <div>
              <h3>Data & privacy</h3>
              <p>Your study information is stored only in this browser.</p>
            </div>
            <span className="ss-metric-icon green">
              <Icon name="target" size={16} />
            </span>
          </div>
          <div className="ss-setting-actions">
            <button className="ss-button secondary" onClick={exportData}>
              <Icon name="download" size={15} /> Export backup
            </button>
            <label className="ss-button secondary ss-file-button">
              <Icon name="upload" size={15} /> Import backup
              <input type="file" accept="application/json,.json" onChange={e => importData(e.target.files?.[0])} />
            </label>
          </div>
          <div className="ss-setting-row">
            <div>
              <strong>Sample data</strong>
              <span>Remove the fictional starter records from this workspace.</span>
            </div>
            <button
              className="ss-text-button"
              onClick={() => {
                setSessions(s => s.filter(x => !x.sample));
                setTasks(t => t.filter(x => !x.sample));
                setShowSample(false);
                notify("Sample data removed.");
              }}
            >
              Remove sample data
            </button>
          </div>
        </Card>
      </div>
    </div>
  );

  const renderPage = () => {
    switch (page) {
      case "overview":
        return overview;
      case "space":
        return studySpace;
      case "plan":
        return dailyPlan;
      case "tracker":
        return tracker;
      case "log":
        return studyLog;
      case "goals":
        return goals;
      case "insights":
        return insights;
      case "focus":
        return focus;
      case "settings":
        return settings;
    }
  };

  const mobileItems: { id: Page | "more"; label: string; icon: IconName }[] = [
    { id: "overview", label: "Home", icon: "grid" },
    { id: "space", label: "Study", icon: "book" },
    { id: "plan", label: "Plan", icon: "calendar" },
    { id: "insights", label: "Insights", icon: "chart" },
    { id: "more", label: "More", icon: "more" },
  ];

  return (
    <div className={`ss-app ${dark ? "ss-dark" : ""} ${reduceMotion ? "ss-reduce-motion" : ""}`}>
      <div className="ss-ambient-canvas" aria-hidden="true">
        <div className="ss-blob ss-blob-gold" />
        <div className="ss-blob ss-blob-sky" />
        <div className="ss-blob ss-blob-mint" />
        <div className="ss-blob ss-blob-lavender" />
        <svg className="ss-abstract-ribbons" viewBox="0 0 1440 900" preserveAspectRatio="none">
          <defs>
            <linearGradient id="ribbonGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#DBEAFE" stopOpacity="0.12" />
            </linearGradient>
            <linearGradient id="ribbonBlue" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#BFDBFE" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <path
            d="M-80 260C220 140 520 340 860 200C1120 90 1320 160 1520 80"
            stroke="url(#ribbonGold)"
            strokeWidth="120"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M-60 690C280 560 610 780 960 640C1210 540 1370 610 1510 530"
            stroke="url(#ribbonBlue)"
            strokeWidth="140"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="ss-shell">
        <div className="ss-desktop-sidebar">{sidebar}</div>
        <main className="ss-main">
          {header}
          <div className="ss-content">{renderPage()}</div>
        </main>
      </div>

      <nav className="ss-mobile-tabs" aria-label="Mobile navigation">
        {mobileItems.map(item => (
          <button
            key={item.id}
            className={item.id === page || (item.id === "more" && mobileMore) ? "active" : ""}
            onClick={() => (item.id === "more" ? setMobileMore(v => !v) : navigate(item.id as Page))}
          >
            <Icon name={item.icon} size={19} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {mobileMore && (
        <div className="ss-mobile-more-backdrop" onClick={() => setMobileMore(false)}>
          <div className="ss-mobile-more ss-glass" onClick={e => e.stopPropagation()}>
            <div className="ss-sheet-grabber" />
            <div className="ss-sheet-title">More in StudySprint</div>
            {[
              { id: "tracker" as Page, label: "Study Tracker", icon: "timer" as IconName },
              { id: "log" as Page, label: "Study Log", icon: "list" as IconName },
              { id: "goals" as Page, label: "Goals & Streaks", icon: "target" as IconName },
              { id: "focus" as Page, label: "Focus Mode", icon: "zap" as IconName },
              { id: "settings" as Page, label: "Settings", icon: "settings" as IconName },
            ].map(item => (
              <button key={item.id} className="ss-mobile-more-row" onClick={() => navigate(item.id)}>
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
                <Icon name="chevron" size={15} />
              </button>
            ))}
          </div>
        </div>
      )}

      {sessionModal && (
        <div
          className="ss-modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setSessionModal(false);
          }}
        >
          <form className="ss-modal ss-glass ss-page-enter" onSubmit={saveSession}>
            <div className="ss-modal-head">
              <div>
                <div className="ss-eyebrow">{editSession ? "Edit entry" : "New entry"}</div>
                <h3>{editSession ? "Edit study session" : "Log a study session"}</h3>
                <p>Capture what you studied and how it felt.</p>
              </div>
              <button
                type="button"
                className="ss-icon-button"
                onClick={() => setSessionModal(false)}
                aria-label="Close"
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="ss-form-grid">
              <label>
                Subject
                <select name="subject" defaultValue={editSession?.subject ?? "Mathematics"}>
                  {SUBJECTS.map(s => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Study mode
                <select name="mode" defaultValue={editSession?.mode ?? "Practice"}>
                  {MODES.map(m => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label className="span-2">
                Topic
                <input
                  name="topic"
                  required
                  defaultValue={editSession?.topic ?? ""}
                  placeholder="What did you work on?"
                />
              </label>
              <label>
                Minutes studied
                <input
                  name="minutes"
                  type="number"
                  min="1"
                  max="1440"
                  required
                  defaultValue={editSession?.minutes ?? 45}
                />
              </label>
              <label>
                Confidence
                <select name="confidence" defaultValue={editSession?.confidence ?? 3}>
                  <option value="1">1 · Need help</option>
                  <option value="2">2 · Unsure</option>
                  <option value="3">3 · Getting there</option>
                  <option value="4">4 · Confident</option>
                  <option value="5">5 · Very confident</option>
                </select>
              </label>
              <label>
                Date
                <input
                  name="date"
                  type="date"
                  max={todayKey()}
                  defaultValue={editSession ? toLocalDateKey(editSession.date) : todayKey()}
                  required
                />
              </label>
            </div>
            <div className="ss-modal-actions">
              <button type="button" className="ss-button secondary" onClick={() => setSessionModal(false)}>
                Cancel
              </button>
              <button type="submit" className="ss-button primary">
                Save session <Icon name="arrow" size={14} />
              </button>
            </div>
          </form>
        </div>
      )}

      {taskModal && (
        <div
          className="ss-modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setTaskModal(false);
          }}
        >
          <form className="ss-modal ss-glass ss-page-enter" onSubmit={saveTask}>
            <div className="ss-modal-head">
              <div>
                <div className="ss-eyebrow">Daily plan</div>
                <h3>Add a task</h3>
                <p>Keep it clear and achievable.</p>
              </div>
              <button type="button" className="ss-icon-button" onClick={() => setTaskModal(false)} aria-label="Close">
                <Icon name="close" />
              </button>
            </div>
            <label className="ss-full-label">
              Task name
              <input
                autoFocus
                value={taskDraft}
                onChange={e => setTaskDraft(e.target.value)}
                placeholder="e.g. Revise one chapter"
                required
              />
            </label>
            <div className="ss-modal-actions">
              <button type="button" className="ss-button secondary" onClick={() => setTaskModal(false)}>
                Cancel
              </button>
              <button type="submit" className="ss-button primary">
                Add task <Icon name="plus" size={14} />
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="ss-toast ss-glass">
          <span>
            <Icon name="circlecheck" size={17} />
          </span>
          {toast}
          <button onClick={() => setToast("")} aria-label="Dismiss">
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
    </div>
  );
};