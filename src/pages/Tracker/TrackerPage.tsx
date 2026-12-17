import { motion } from "framer-motion";
import { Pause, Play, RotateCcw, Square } from "lucide-react";
import { FluidConfidencePicker } from "@/components/MotionPrimitives";
import { useWorkspace } from "@/context/WorkspaceContext";
import { CONFIDENCE_LABELS, DEFAULT_SUBJECTS, STUDY_MODES } from "@/utils/constants";

export function TrackerPage() {
  const {
    tracker,
    trackerElapsedMs,
    startTracker,
    pauseTracker,
    resetTracker,
    finishTrackerAndSave,
    updateTrackerMeta,
    snapshot,
  } = useWorkspace();

  const totalSeconds = Math.floor(trackerElapsedMs / 1000);
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const clockLabel = `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  return (
    <motion.div
      className="wp-page"
      initial={snapshot.preferences.reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="wp-page-head">
        <div>
          <div className="wp-kicker">Wall-clock synced session</div>
          <h1>Study Tracker</h1>
          <p>
            Time a live study block across route switches or background tabs, then save straight to your Study Log.
          </p>
        </div>
      </div>

      <div className="wp-two-col">
        <section className="wp-card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "0.84rem", fontWeight: 700, color: tracker.running ? "var(--wp-cobalt)" : "var(--wp-ink-muted)" }}>
              {tracker.running ? "Tracking in progress" : totalSeconds > 0 ? "Paused" : "Ready when you are"}
            </span>
            <span style={{ fontSize: "0.82rem", color: "var(--wp-ink-muted)" }}>
              {tracker.subject} · {tracker.mode}
            </span>
          </div>

          <div className="wp-clock-display" aria-live="off">
            {clockLabel}
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {tracker.running ? (
              <>
                <button type="button" className="wp-btn wp-btn-secondary" onClick={pauseTracker}>
                  <Pause size={15} /> Pause
                </button>
                <button type="button" className="wp-btn wp-btn-primary" onClick={finishTrackerAndSave}>
                  <Square size={14} /> Finish &amp; save
                </button>
              </>
            ) : (
              <>
                <button type="button" className="wp-btn wp-btn-primary" onClick={startTracker}>
                  <Play size={15} /> {totalSeconds > 0 ? "Resume" : "Start session"}
                </button>
                {totalSeconds > 0 && (
                  <>
                    <button type="button" className="wp-btn wp-btn-secondary" onClick={finishTrackerAndSave}>
                      <Square size={14} /> Save ({Math.max(1, Math.round(totalSeconds / 60))}m)
                    </button>
                    <button type="button" className="wp-btn wp-btn-ghost" onClick={resetTracker}>
                      <RotateCcw size={14} /> Reset
                    </button>
                  </>
                )}
              </>
            )}
          </div>

          <div className="wp-form-grid" style={{ paddingTop: 12, borderTop: "1px solid var(--wp-border)" }}>
            <label className="wp-field">
              Subject
              <select
                className="wp-select"
                value={tracker.subject}
                onChange={(e) => updateTrackerMeta({ subject: e.target.value })}
              >
                {DEFAULT_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="wp-field">
              Study mode
              <select
                className="wp-select"
                value={tracker.mode}
                onChange={(e) => updateTrackerMeta({ mode: e.target.value as typeof tracker.mode })}
              >
                {STUDY_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="wp-field span-2">
              Topic (optional while running)
              <input
                className="wp-input"
                value={tracker.topic}
                onChange={(e) => updateTrackerMeta({ topic: e.target.value })}
                placeholder="e.g. Trigonometric identities"
                maxLength={120}
              />
            </label>

            <div className="wp-field span-2">
              <span>
                Confidence rating: <strong>{tracker.confidence} / 5</strong> · {CONFIDENCE_LABELS[tracker.confidence]}
              </span>
              <FluidConfidencePicker
                value={tracker.confidence}
                onChange={(score) => updateTrackerMeta({ confidence: score })}
                reducedMotion={snapshot.preferences.reducedMotion}
              />
            </div>
          </div>
        </section>

        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>Study modes</h2>
              <p>Match your timer to the type of work</p>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8 }}>
            {STUDY_MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => updateTrackerMeta({ mode: m })}
                className={`wp-btn ${tracker.mode === m ? "wp-btn-primary" : "wp-btn-secondary"}`}
                style={{ justifyContent: "flex-start", fontSize: "0.82rem", paddingInline: 12 }}
              >
                {m}
              </button>
            ))}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
