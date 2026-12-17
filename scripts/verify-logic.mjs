import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const root = process.cwd();
const tmpDir = path.join(root, ".tmp-verify");

fs.rmSync(tmpDir, { recursive: true, force: true });
fs.mkdirSync(path.join(tmpDir, "utils"), { recursive: true });
fs.mkdirSync(path.join(tmpDir, "types"), { recursive: true });

const filesToCompile = [
  "src/types/study.ts",
  "src/utils/dates.ts",
  "src/utils/constants.ts",
  "src/utils/validation.ts",
  "src/utils/analytics.ts",
  "src/utils/storage.ts",
];

for (const rel of filesToCompile) {
  const source = fs.readFileSync(path.join(root, rel), "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const rewritten = transpiled.outputText.replace(
    /require\("@\/([^"]+)"\)/g,
    (_, target) => `require("${path.join(tmpDir, target).replace(/\\/g, "/")}.cjs")`,
  );
  const outPath = path.join(tmpDir, rel.replace(/^src\//, "").replace(/\.ts$/, ".cjs"));
  fs.writeFileSync(outPath, rewritten, "utf8");
}

const require = createRequire(import.meta.url);
const dates = require(path.join(tmpDir, "utils/dates.cjs"));
const validation = require(path.join(tmpDir, "utils/validation.cjs"));
const analytics = require(path.join(tmpDir, "utils/analytics.cjs"));
const storage = require(path.join(tmpDir, "utils/storage.cjs"));
const { DEFAULT_SUBJECTS } = require(path.join(tmpDir, "utils/constants.cjs"));

try {
  const fixedNow = new Date(2026, 11, 17, 14, 30, 0, 0); // Dec 17, 2026 local

  // 1. Rolling 7-day range & zero-activity days
  const weekKeys = dates.getRollingWeekKeys(fixedNow);
  assert.equal(weekKeys.length, 7);
  assert.equal(weekKeys[0], "2026-12-11");
  assert.equal(weekKeys[6], "2026-12-17");

  const sampleSessions = [
    {
      id: "a",
      subject: "Mathematics",
      topic: "Vectors",
      minutes: 45,
      confidence: 4,
      mode: "Practice",
      date: "2026-12-17",
      createdAt: 200,
    },
    {
      id: "b",
      subject: "Mathematics",
      topic: "Earlier same day",
      minutes: 30,
      confidence: 3,
      mode: "Revision",
      date: "2026-12-17",
      createdAt: 100,
    },
    {
      id: "c",
      subject: "Science",
      topic: "Optics",
      minutes: 50,
      confidence: 2,
      mode: "Deep focus",
      date: "2026-12-13",
      createdAt: 300,
    },
    {
      id: "old",
      subject: "History",
      topic: "Ancient India",
      minutes: 60,
      confidence: 5,
      mode: "Reading",
      date: "2026-12-10", // outside rolling 7 days
      createdAt: 400,
    },
  ];

  // 2. Daily study activity includes all 7 days including zeroes and excludes 8th day ago
  const activity = analytics.getDailyStudyActivity(sampleSessions, fixedNow);
  assert.equal(activity.days.length, 7);
  assert.equal(activity.totalMinutes, 125);
  assert.equal(activity.activeDays, 2);
  assert.equal(activity.days.find((d) => d.dateKey === "2026-12-17").minutes, 75);
  assert.equal(activity.days.find((d) => d.dateKey === "2026-12-15").minutes, 0);

  // 3. Newest-first chronological ordering (study date desc, then createdAt desc)
  const ordered = analytics.sortSessionsNewestFirst(sampleSessions);
  assert.deepEqual(
    ordered.map((s) => s.id),
    ["a", "b", "c", "old"],
  );

  // 4. Weekly goal math
  const progress = analytics.getWeeklyGoalProgress(sampleSessions, 4, fixedNow);
  assert.equal(progress.weekMinutes, 125);
  assert.equal(progress.remainingMinutes, 115);
  assert.equal(progress.percent, 52);

  // 5. Validation checks (reject empty, impossible, future, invalid minutes, invalid confidence)
  assert.equal(
    validation.validateSessionInput(
      { subject: "Science", topic: "   ", minutes: 30, confidence: 3, mode: "Practice", date: "2026-12-17" },
      fixedNow,
    ).valid,
    false,
  );
  assert.equal(
    validation.validateSessionInput(
      { subject: "Science", topic: "Atoms", minutes: 0, confidence: 3, mode: "Practice", date: "2026-12-17" },
      fixedNow,
    ).valid,
    false,
  );
  assert.equal(
    validation.validateSessionInput(
      { subject: "Science", topic: "Atoms", minutes: 30, confidence: 6, mode: "Practice", date: "2026-12-17" },
      fixedNow,
    ).valid,
    false,
  );
  assert.equal(
    validation.validateSessionInput(
      { subject: "Science", topic: "Atoms", minutes: 30, confidence: 3, mode: "Practice", date: "2026-02-30" },
      fixedNow,
    ).valid,
    false,
  );
  assert.equal(
    validation.validateSessionInput(
      { subject: "Science", topic: "Atoms", minutes: 30, confidence: 3, mode: "Practice", date: "2026-12-18" },
      fixedNow,
    ).valid,
    false,
  );
  const validRes = validation.validateSessionInput(
    { subject: "Science", topic: "Atoms", minutes: 40, confidence: 4, mode: "Practice", date: "2026-12-17" },
    fixedNow,
  );
  assert.equal(validRes.valid, true);

  // 6. Search + subject + date range filtering
  const filtered = analytics.filterSessions(sampleSessions, {
    query: "opt",
    subject: "Science",
    dateFrom: "2026-12-12",
    dateTo: "2026-12-14",
  });
  assert.deepEqual(
    filtered.map((s) => s.id),
    ["c"],
  );

  // 7. Data-driven alerts include date-gap alert
  const summaries = analytics.getSubjectSummaries(sampleSessions, DEFAULT_SUBJECTS, fixedNow);
  const alerts = analytics.getDataDrivenAlerts(sampleSessions, summaries, 4, "2026-12-25", fixedNow);
  assert.ok(alerts.length >= 2);
  assert.ok(alerts.some((a) => a.kind === "date-gap" || a.kind === "exam"));

  // 8. Streak math
  const streak = analytics.getStudyStreak(sampleSessions, fixedNow);
  assert.equal(streak, 1);

  // 9. Safe storage normalization rejects corrupted payloads
  assert.equal(storage.normalizeWorkspacePayload({ version: 2 }), null);
  const normalized = storage.normalizeWorkspacePayload({
    version: 1,
    sessions: sampleSessions,
    tasks: [],
    notes: {},
    showSample: false,
    preferences: { weeklyGoal: 10, dailyGoal: 60, dark: true, examDate: "2027-01-15" },
  });
  assert.ok(normalized && normalized.sessions.length >= 3);

  // 10. Fixed-interval spaced revision ladder
  const revLow = analytics.computeNextRevisionSchedule(3, 2, fixedNow);
  assert.equal(revLow.nextIntervalDays, 1);
  assert.equal(revLow.nextReviewDate, "2026-12-18");
  const revHigh = analytics.computeNextRevisionSchedule(3, 5, fixedNow);
  assert.equal(revHigh.nextIntervalDays, 7);
  assert.equal(revHigh.nextReviewDate, "2026-12-24");

  console.log("StudySprint logic verification passed (10/10 suites).");
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
