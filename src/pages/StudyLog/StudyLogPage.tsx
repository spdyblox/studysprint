import { motion } from "framer-motion";
import { Edit3, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { SearchInput } from "@/components/SearchInput";
import { useWorkspace } from "@/context/WorkspaceContext";
import { filterSessions } from "@/utils/analytics";
import { CONFIDENCE_LABELS, DEFAULT_SUBJECTS, SUBJECT_COLORS } from "@/utils/constants";
import { addDaysToKey, formatMinutes, formatShortDate, todayKey } from "@/utils/dates";

export function StudyLogPage() {
  const {
    orderedSessions,
    openNewSessionModal,
    openEditSessionModal,
    deleteSession,
    snapshot,
    searchQuery,
    setSearchQuery,
  } = useWorkspace();

  const location = useLocation();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [subject, setSubject] = useState("All subjects");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    const state = location.state as { focusSearch?: boolean } | null;
    if (state?.focusSearch) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [location.state]);

  const subjectOptions = useMemo(
    () => Array.from(new Set([...DEFAULT_SUBJECTS, ...orderedSessions.map((s) => s.subject)])),
    [orderedSessions],
  );

  const filtered = useMemo(
    () => filterSessions(orderedSessions, { query: searchQuery, subject, dateFrom, dateTo }),
    [orderedSessions, searchQuery, subject, dateFrom, dateTo],
  );

  const filteredMinutes = useMemo(
    () => filtered.reduce((sum, s) => sum + s.minutes, 0),
    [filtered],
  );

  const hasFilters = Boolean(searchQuery.trim() || subject !== "All subjects" || dateFrom || dateTo);

  const resetFilters = () => {
    setSearchQuery("");
    setSubject("All subjects");
    setDateFrom("");
    setDateTo("");
  };

  const applyRollingWeek = () => {
    const today = todayKey();
    setDateFrom(addDaysToKey(today, -6));
    setDateTo(today);
  };

  return (
    <motion.div
      className="wp-page"
      initial={snapshot.preferences.reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="wp-page-head">
        <div>
          <div className="wp-kicker">Chronological record</div>
          <h1>Study Log</h1>
          <p>
            Search, filter by subject or calendar date range, and edit or remove any saved session.
          </p>
        </div>
        <div className="wp-head-actions">
          <button type="button" className="wp-btn wp-btn-secondary" onClick={applyRollingWeek}>
            This rolling week
          </button>
          <button type="button" className="wp-btn wp-btn-primary" onClick={() => openNewSessionModal()}>
            <Plus size={16} /> Log session
          </button>
        </div>
      </div>

      <section className="wp-card" aria-label="Session filters and history">
        <div className="wp-log-toolbar">
          <label className="wp-field">
            Search topic, subject, or mode
            <SearchInput
              ref={searchInputRef}
              variant="page"
              name="study-log-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search quadratic, biology, revision…"
            />
          </label>

          <label className="wp-field">
            Subject
            <select
              className="wp-select"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              <option value="All subjects">All subjects</option>
              {subjectOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="wp-field">
            From date
            <input
              className="wp-input wp-tabular"
              type="date"
              max={dateTo || todayKey()}
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </label>

          <label className="wp-field">
            To date
            <input
              className="wp-input wp-tabular"
              type="date"
              min={dateFrom || undefined}
              max={todayKey()}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </label>

          <button
            type="button"
            className="wp-btn wp-btn-secondary"
            disabled={!hasFilters}
            onClick={resetFilters}
            style={{ opacity: hasFilters ? 1 : 0.55 }}
          >
            <RotateCcw size={14} /> Clear
          </button>
        </div>

        <div
          className="wp-tabular"
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
            fontSize: "0.82rem",
            color: "var(--wp-ink-muted)",
            marginBottom: 10,
          }}
        >
          <span>
            Showing <strong style={{ color: "var(--wp-ink)" }}>{filtered.length}</strong>{" "}
            {filtered.length === 1 ? "entry" : "entries"}
          </span>
          <span>
            Filtered total: <strong style={{ color: "var(--wp-ink)" }}>{formatMinutes(filteredMinutes)}</strong>
          </span>
        </div>

        {filtered.length > 0 ? (
          <div className="wp-log-table">
            <div className="wp-log-head">
              <span>Subject &amp; topic</span>
              <span>Study date</span>
              <span>Duration</span>
              <span>Confidence</span>
              <span style={{ textAlign: "right" }}>Actions</span>
            </div>

            {filtered.map((session) => {
              const palette = SUBJECT_COLORS[session.subject] ?? {
                cobalt: "var(--wp-cobalt)",
                tint: "var(--wp-cobalt-soft)",
                badge: "var(--wp-cobalt)",
              };
              return (
                <div className="wp-log-row" key={session.id}>
                  <div className="wp-row-main">
                    <span
                      className="wp-subject-dot"
                      style={{ background: palette.tint, color: palette.cobalt }}
                      aria-hidden="true"
                    >
                      {session.subject[0]}
                    </span>
                    <div className="wp-row-text">
                      <strong>{session.subject}</strong>
                      <span>
                        {session.topic} · {session.mode}
                      </span>
                    </div>
                  </div>

                  <span className="wp-tabular" style={{ fontSize: "0.85rem", color: "var(--wp-ink-secondary)" }}>
                    {formatShortDate(session.date)}
                  </span>

                  <strong className="wp-mono" style={{ fontSize: "0.88rem" }}>
                    {formatMinutes(session.minutes)}
                  </strong>

                  <div
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                    title={`Confidence ${session.confidence}/5 · ${CONFIDENCE_LABELS[session.confidence]}`}
                  >
                    <span className="wp-conf-dots" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <i key={n} className={n <= session.confidence ? "filled" : ""} />
                      ))}
                    </span>
                    <span className="wp-tabular" style={{ fontSize: "0.78rem", color: "var(--wp-ink-muted)" }}>
                      {session.confidence}/5
                    </span>
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                    <button
                      type="button"
                      className="wp-icon-btn"
                      onClick={() => openEditSessionModal(session)}
                      aria-label={`Edit ${session.subject} session`}
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      className="wp-icon-btn danger"
                      onClick={() => deleteSession(session.id)}
                      aria-label={`Delete ${session.subject} session`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="wp-empty">
            <strong>No matching study sessions</strong>
            <p>
              {hasFilters
                ? "Try clearing your search or widening the selected date range."
                : "Your study history is empty. Log your first session to begin tracking."}
            </p>
            {hasFilters ? (
              <button type="button" className="wp-btn wp-btn-secondary" onClick={resetFilters}>
                Reset all filters
              </button>
            ) : (
              <button type="button" className="wp-btn wp-btn-primary" onClick={() => openNewSessionModal()}>
                <Plus size={15} /> Log first session
              </button>
            )}
          </div>
        )}
      </section>
    </motion.div>
  );
}
