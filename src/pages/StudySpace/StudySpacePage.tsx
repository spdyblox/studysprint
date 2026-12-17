import { motion } from "framer-motion";
import { ArrowLeft, ChevronRight, FileText, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useWorkspace } from "@/context/WorkspaceContext";
import { SUBJECT_COLORS, SUBJECT_STARTER_CHAPTERS } from "@/utils/constants";
import { formatMinutes, formatShortDate } from "@/utils/dates";

export function StudySpacePage() {
  const { subject: subjectParam } = useParams<{ subject?: string }>();
  const navigate = useNavigate();
  const {
    subjectSummaries,
    orderedSessions,
    snapshot,
    setTopicNote,
    openNewSessionModal,
    openEditSessionModal,
    notify,
  } = useWorkspace();

  const decodedSubject = subjectParam ? decodeURIComponent(subjectParam) : null;
  const [selectedChapter, setSelectedChapter] = useState<string | null>(null);

  if (decodedSubject) {
    const summary = subjectSummaries.find((s) => s.name === decodedSubject);
    const chapters = SUBJECT_STARTER_CHAPTERS[decodedSubject] ?? [
      "Core Fundamentals",
      "Worked Examples & Problem Sets",
      "Revision & Self-Testing",
    ];
    const activeTopic = selectedChapter ?? chapters[0];
    const noteKey = `${decodedSubject}::${activeTopic}`;
    const noteValue = snapshot.notes[noteKey] ?? "";
    const subjectSessions = orderedSessions.filter((s) => s.subject === decodedSubject);
    const palette = SUBJECT_COLORS[decodedSubject] ?? {
      cobalt: "var(--wp-cobalt)",
      tint: "var(--wp-cobalt-soft)",
      badge: "var(--wp-cobalt)",
    };

    return (
      <motion.div
        className="wp-page"
        initial={snapshot.preferences.reducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <div>
          <Link to="/space" className="wp-link-btn">
            <ArrowLeft size={15} /> All subjects
          </Link>
        </div>

        <section className="wp-card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span
              className="wp-subject-dot"
              style={{
                width: 48,
                height: 48,
                fontSize: "1.2rem",
                background: palette.tint,
                color: palette.cobalt,
              }}
            >
              {decodedSubject[0]}
            </span>
            <div>
              <div className="wp-kicker">Subject workspace</div>
              <h1 style={{ fontFamily: "var(--wp-font-display)", margin: 0, fontSize: "1.65rem" }}>
                {decodedSubject}
              </h1>
              <span className="wp-tabular" style={{ fontSize: "0.85rem", color: "var(--wp-ink-muted)" }}>
                {summary ? formatMinutes(summary.totalMinutes) : "0m"} all-time ·{" "}
                {summary?.sessionCount ?? 0} sessions · Confidence{" "}
                {summary?.averageConfidence !== null && summary?.averageConfidence !== undefined
                  ? `${summary.averageConfidence.toFixed(1)} / 5`
                  : "—"}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="wp-btn wp-btn-primary"
            onClick={() => openNewSessionModal(decodedSubject)}
          >
            <Plus size={15} /> Log {decodedSubject}
          </button>
        </section>

        <div className="wp-two-col">
          <section className="wp-card">
            <div className="wp-card-head">
              <div>
                <h2>Chapters &amp; revision notes</h2>
                <p>Select a chapter to write local study notes</p>
              </div>
            </div>

            <div className="wp-list" style={{ marginBottom: 14 }}>
              {chapters.map((chapter, idx) => {
                const isSelected = activeTopic === chapter;
                return (
                  <button
                    key={chapter}
                    type="button"
                    onClick={() => setSelectedChapter(chapter)}
                    className="wp-row"
                    style={{
                      background: isSelected ? "var(--wp-cobalt-soft)" : "transparent",
                      border: "none",
                      borderBottom: "1px solid var(--wp-border)",
                      borderRadius: isSelected ? 10 : 0,
                      paddingInline: 10,
                      cursor: "pointer",
                      textAlign: "left",
                      width: "100%",
                    }}
                  >
                    <div className="wp-row-main">
                      <span className="wp-mono" style={{ fontSize: "0.78rem", color: "var(--wp-cobalt)", fontWeight: 700 }}>
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="wp-row-text">
                        <strong>{chapter}</strong>
                        <span>{snapshot.notes[`${decodedSubject}::${chapter}`]?.trim() ? "Has saved notes" : "Tap to add notes"}</span>
                      </div>
                    </div>
                    <FileText size={15} style={{ color: isSelected ? "var(--wp-cobalt)" : "var(--wp-ink-muted)" }} />
                  </button>
                );
              })}
            </div>

            <label className="wp-field">
              Notes · {activeTopic}
              <textarea
                className="wp-textarea"
                value={noteValue}
                onChange={(e) => setTopicNote(noteKey, e.target.value)}
                placeholder="Key formulas, weak points, and definitions…"
              />
            </label>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
              <span style={{ fontSize: "0.78rem", color: "var(--wp-ink-muted)" }}>
                Autosaved in local browser storage
              </span>
              <button
                type="button"
                className="wp-btn wp-btn-secondary"
                onClick={() => notify(`Notes saved for ${decodedSubject}.`)}
              >
                Done
              </button>
            </div>
          </section>

          <section className="wp-card">
            <div className="wp-card-head">
              <div>
                <h2>Recent {decodedSubject} sessions</h2>
                <p>Tap edit to update duration or confidence</p>
              </div>
            </div>

            {subjectSessions.length > 0 ? (
              <div className="wp-list">
                {subjectSessions.map((session) => (
                  <div className="wp-row" key={session.id}>
                    <div className="wp-row-text">
                      <strong>{session.topic}</strong>
                      <span>
                        {session.mode} · {formatShortDate(session.date)} · Confidence {session.confidence}/5
                      </span>
                    </div>
                    <div className="wp-row-right">
                      <span className="wp-mono" style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                        {formatMinutes(session.minutes)}
                      </span>
                      <button
                        type="button"
                        className="wp-link-btn"
                        onClick={() => openEditSessionModal(session)}
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="wp-empty">
                <p>No sessions logged for {decodedSubject} yet.</p>
                <button
                  type="button"
                  className="wp-btn wp-btn-primary"
                  onClick={() => openNewSessionModal(decodedSubject)}
                >
                  <Plus size={15} /> Log first session
                </button>
              </div>
            )}
          </section>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="wp-page"
      initial={snapshot.preferences.reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="wp-page-head">
        <div>
          <div className="wp-kicker">Your learning map</div>
          <h1>Study Space</h1>
          <p>Explore subject progress, average confidence, and chapter notes in one place.</p>
        </div>
        <button type="button" className="wp-btn wp-btn-primary" onClick={() => openNewSessionModal()}>
          <Plus size={16} /> Log session
        </button>
      </div>

      <div className="wp-subject-grid">
        {subjectSummaries.map((subject) => {
          const palette = SUBJECT_COLORS[subject.name] ?? {
            cobalt: "var(--wp-cobalt)",
            tint: "var(--wp-cobalt-soft)",
            badge: "var(--wp-cobalt)",
          };
          const progressPct = Math.min(100, Math.round((subject.totalMinutes / 240) * 100));
          return (
            <button
              key={subject.name}
              type="button"
              className="wp-card wp-subject-tile"
              onClick={() => navigate(`/subjects/${encodeURIComponent(subject.name)}`)}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                <span
                  className="wp-subject-dot"
                  style={{ background: palette.tint, color: palette.cobalt }}
                >
                  {subject.name[0]}
                </span>
                <ChevronRight size={16} style={{ color: "var(--wp-ink-muted)" }} />
              </div>

              <div>
                <strong style={{ display: "block", fontSize: "1.02rem", fontFamily: "var(--wp-font-display)" }}>
                  {subject.name}
                </strong>
                <span className="wp-tabular" style={{ fontSize: "0.82rem", color: "var(--wp-ink-muted)" }}>
                  {subject.sessionCount} session{subject.sessionCount === 1 ? "" : "s"} ·{" "}
                  {subject.averageConfidence !== null
                    ? `Confidence ${subject.averageConfidence.toFixed(1)}/5`
                    : "No ratings yet"}
                </span>
              </div>

              <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 6 }}>
                <div className="wp-progress-track">
                  <span
                    className="wp-progress-fill"
                    style={{ width: `${progressPct}%`, background: palette.cobalt }}
                  />
                </div>
                <span className="wp-tabular" style={{ fontSize: "0.79rem", color: "var(--wp-ink-secondary)", fontWeight: 600 }}>
                  {subject.totalMinutes > 0
                    ? `${formatMinutes(subject.totalMinutes)} total · ${formatMinutes(subject.weekMinutes)} this week`
                    : "Ready for your first session"}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
