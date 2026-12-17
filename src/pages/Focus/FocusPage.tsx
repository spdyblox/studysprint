import { motion } from "framer-motion";
import { ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import type { CSSProperties } from "react";
import { APPLE_SPRING_SNAPPY } from "@/components/MotionPrimitives";
import { useWorkspace } from "@/context/WorkspaceContext";
import type { FocusInterval } from "@/types/study";
import { DEFAULT_SUBJECTS } from "@/utils/constants";

export function FocusPage() {
  const {
    focus,
    focusRemainingMs,
    toggleFocusTimer,
    resetFocusTimer,
    switchFocusInterval,
    setFocusDuration,
    setFocusSubject,
    openNewSessionModal,
    snapshot,
  } = useWorkspace();

  const totalMs =
    (focus.interval === "Focus" ? focus.focusMinutes : focus.interval === "Short break" ? 5 : 15) *
    60 *
    1000;
  const secondsLeft = Math.ceil(focusRemainingMs / 1000);
  const progressPct = totalMs > 0 ? Math.min(100, ((totalMs - focusRemainingMs) / totalMs) * 100) : 0;
  const formatted = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
    secondsLeft % 60,
  ).padStart(2, "0")}`;

  const elapsedWholeMinutes = Math.max(
    1,
    Math.round((totalMs - focusRemainingMs) / 60000) || focus.focusMinutes,
  );

  return (
    <motion.div
      className="wp-page"
      initial={snapshot.preferences.reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="wp-page-head">
        <div>
          <div className="wp-kicker">Calm Pomodoro timer</div>
          <h1>Focus Mode</h1>
          <p>Wall-clock countdown ring that continues accurately across routes and browser tabs.</p>
        </div>
      </div>

      <div className="wp-two-col">
        <section className="wp-card" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div className="wp-segmented">
            {(["Focus", "Short break", "Long break"] as FocusInterval[]).map((item) => (
              <button
                key={item}
                type="button"
                className={focus.interval === item ? "active" : ""}
                onClick={() => switchFocusInterval(item)}
              >
                {focus.interval === item && (
                  <motion.span
                    layoutId="wp-focus-segment"
                    className="wp-seg-thumb"
                    transition={APPLE_SPRING_SNAPPY}
                    aria-hidden="true"
                  />
                )}
                {item}
              </button>
            ))}
          </div>

          <div
            className="wp-focus-ring"
            style={{ "--timer-progress": `${progressPct}%` } as CSSProperties}
            role="timer"
            aria-label={`${focus.interval} timer: ${formatted}`}
          >
            <div className="wp-focus-ring-inner">
              <strong className="wp-mono" style={{ fontSize: "2.35rem", letterSpacing: "-0.04em" }}>
                {formatted}
              </strong>
              <span style={{ fontSize: "0.82rem", color: "var(--wp-ink-muted)" }}>
                {focus.running ? `${focus.subject} · Running` : focus.interval}
              </span>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <button type="button" className="wp-btn wp-btn-primary" onClick={toggleFocusTimer}>
              {focus.running ? <Pause size={15} /> : <Play size={15} />}
              <span>{focus.running ? "Pause" : secondsLeft === 0 ? "Restart" : "Start"}</span>
            </button>
            <button type="button" className="wp-btn wp-btn-secondary" onClick={resetFocusTimer}>
              <RotateCcw size={15} /> Reset
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            <span style={{ fontSize: "0.82rem", color: "var(--wp-ink-muted)" }}>Focus length:</span>
            {[15, 25, 45, 60].map((len) => (
              <button
                key={len}
                type="button"
                className={`wp-btn ${focus.focusMinutes === len ? "wp-btn-primary" : "wp-btn-secondary"}`}
                style={{ minHeight: 34, padding: "4px 12px", fontSize: "0.82rem" }}
                onClick={() => setFocusDuration(len)}
              >
                {len}m
              </button>
            ))}
          </div>
        </section>

        <section className="wp-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <div className="wp-kicker">Turn focus into progress</div>
            <h2 style={{ fontFamily: "var(--wp-font-display)", margin: "4px 0 8px", fontSize: "1.25rem" }}>
              Log your block when finished
            </h2>
            <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--wp-ink-secondary)", lineHeight: 1.55 }}>
              Select your subject and send completed focus minutes directly to your Study Log with one tap.
            </p>
          </div>

          <label className="wp-field">
            Focus subject
            <select
              className="wp-select"
              value={focus.subject}
              onChange={(e) => setFocusSubject(e.target.value)}
            >
              {DEFAULT_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="wp-btn wp-btn-primary"
            style={{ alignSelf: "flex-start" }}
            onClick={() =>
              openNewSessionModal(
                focus.subject,
                focus.interval === "Focus" ? elapsedWholeMinutes : focus.focusMinutes,
              )
            }
          >
            <span>Log {focus.subject} block ({elapsedWholeMinutes}m)</span>
            <ArrowRight size={15} />
          </button>
        </section>
      </div>
    </motion.div>
  );
}
