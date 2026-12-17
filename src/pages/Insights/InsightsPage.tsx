import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useWorkspace } from "@/context/WorkspaceContext";
import { SUBJECT_COLORS } from "@/utils/constants";
import { formatMinutes } from "@/utils/dates";

export function InsightsPage() {
  const { subjectSummaries, weakestSubject, weeklyProgress, snapshot } = useWorkspace();

  const ratedSubjects = subjectSummaries
    .filter((s) => s.averageConfidence !== null)
    .sort((a, b) => (a.averageConfidence ?? 0) - (b.averageConfidence ?? 0));

  const weeklySubjects = subjectSummaries
    .filter((s) => s.weekMinutes > 0)
    .sort((a, b) => b.weekMinutes - a.weekMinutes);

  const topSubject = weeklySubjects[0] ?? null;

  return (
    <motion.div
      className="wp-page"
      initial={snapshot.preferences.reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="wp-page-head">
        <div>
          <div className="wp-kicker">Evidence-based analysis</div>
          <h1>Insights</h1>
          <p>Every metric below is calculated directly from your saved study sessions.</p>
        </div>
      </div>

      <div className="wp-two-col">
        <section className="wp-card">
          <div className="wp-kicker">Revision priority</div>
          <h2 style={{ fontFamily: "var(--wp-font-display)", margin: "4px 0 8px", fontSize: "1.3rem" }}>
            {weakestSubject
              ? `${weakestSubject.name} has the lowest average confidence.`
              : "Log sessions with confidence ratings to surface priorities."}
          </h2>
          <p style={{ margin: "0 0 16px", fontSize: "0.9rem", color: "var(--wp-ink-secondary)", lineHeight: 1.5 }}>
            {weakestSubject
              ? `Average reflection rating is ${weakestSubject.averageConfidence?.toFixed(
                  1,
                )} / 5 across ${weakestSubject.sessionCount} session${
                  weakestSubject.sessionCount === 1 ? "" : "s"
                }.`
              : "Once rated sessions exist, StudySprint highlights subjects that could benefit from revision."}
          </p>
          <Link
            to={weakestSubject ? `/subjects/${encodeURIComponent(weakestSubject.name)}` : "/space"}
            className="wp-btn wp-btn-primary"
          >
            <span>{weakestSubject ? `Review ${weakestSubject.name}` : "Open Study Space"}</span>
            <ArrowRight size={15} />
          </Link>
        </section>

        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>Rolling 7-day summary</h2>
              <p>Session cadence and pacing</p>
            </div>
          </div>
          <div className="wp-list">
            <div className="wp-row">
              <span>Sessions this week</span>
              <strong className="wp-mono">{weeklyProgress.sessionCount}</strong>
            </div>
            <div className="wp-row">
              <span>Average session duration</span>
              <strong className="wp-mono">
                {weeklyProgress.sessionCount
                  ? formatMinutes(Math.round(weeklyProgress.weekMinutes / weeklyProgress.sessionCount))
                  : "—"}
              </strong>
            </div>
            <div className="wp-row">
              <span>Most studied subject</span>
              <strong>{topSubject ? `${topSubject.name} (${formatMinutes(topSubject.weekMinutes)})` : "—"}</strong>
            </div>
          </div>
        </section>

        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>Confidence by subject</h2>
              <p>Ordered lowest to highest average (1–5)</p>
            </div>
          </div>
          {ratedSubjects.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {ratedSubjects.map((subject) => {
                const avg = subject.averageConfidence ?? 0;
                const palette = SUBJECT_COLORS[subject.name] ?? {
                  cobalt: "var(--wp-cobalt)",
                  tint: "var(--wp-cobalt-soft)",
                  badge: "var(--wp-cobalt)",
                };
                return (
                  <div key={subject.name}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem", marginBottom: 6 }}>
                      <strong>{subject.name}</strong>
                      <span className="wp-mono">{avg.toFixed(1)} / 5</span>
                    </div>
                    <div className="wp-progress-track">
                      <span
                        className="wp-progress-fill"
                        style={{ width: `${(avg / 5) * 100}%`, background: palette.cobalt }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: "var(--wp-ink-muted)", fontSize: "0.86rem" }}>No rated sessions yet.</p>
          )}
        </section>

        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>Weekly time distribution</h2>
              <p>Minutes logged across rolling 7 days</p>
            </div>
          </div>
          {weeklySubjects.length > 0 ? (
            <div className="wp-list">
              {weeklySubjects.map((subject) => {
                const palette = SUBJECT_COLORS[subject.name] ?? {
                  cobalt: "var(--wp-cobalt)",
                  tint: "var(--wp-cobalt-soft)",
                  badge: "var(--wp-cobalt)",
                };
                return (
                  <div className="wp-row" key={subject.name}>
                    <div className="wp-row-main">
                      <span
                        className="wp-subject-dot"
                        style={{ background: palette.tint, color: palette.cobalt }}
                      >
                        {subject.name[0]}
                      </span>
                      <strong>{subject.name}</strong>
                    </div>
                    <strong className="wp-mono">{formatMinutes(subject.weekMinutes)}</strong>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: "var(--wp-ink-muted)", fontSize: "0.86rem" }}>No study minutes recorded this week.</p>
          )}
        </section>
      </div>
    </motion.div>
  );
}
