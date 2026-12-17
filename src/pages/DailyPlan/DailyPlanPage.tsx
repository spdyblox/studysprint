import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { APPLE_SPRING_SETTLE } from "@/components/MotionPrimitives";
import { useWorkspace } from "@/context/WorkspaceContext";
import { formatShortDate, todayKey } from "@/utils/dates";

export function DailyPlanPage() {
  const { snapshot, openTaskModal, toggleTask, deleteTask } = useWorkspace();
  const currentToday = todayKey();

  const todayTasks = snapshot.tasks.filter((t) => t.due === currentToday);
  const upcomingOrPast = snapshot.tasks.filter((t) => t.due !== currentToday);
  const completedCount = todayTasks.filter((t) => t.done).length;
  const pct = todayTasks.length ? Math.round((completedCount / todayTasks.length) * 100) : 0;

  return (
    <motion.div
      className="wp-page"
      initial={snapshot.preferences.reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="wp-page-head">
        <div>
          <div className="wp-kicker">Focused execution</div>
          <h1>Daily Plan</h1>
          <p>Lightweight study actions that support your session goals without clutter.</p>
        </div>
        <button type="button" className="wp-btn wp-btn-primary" onClick={openTaskModal}>
          <Plus size={16} /> Add task
        </button>
      </div>

      <section className="wp-card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div>
          <div className="wp-kicker">Today&apos;s completion</div>
          <strong className="wp-tabular" style={{ fontSize: "1.45rem", fontFamily: "var(--wp-font-display)" }}>
            {completedCount} of {todayTasks.length} tasks done
          </strong>
        </div>
        <div style={{ minWidth: 220, flex: "0 1 280px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: 6 }}>
            <span style={{ color: "var(--wp-ink-muted)" }}>Progress</span>
            <strong className="wp-mono">{pct}%</strong>
          </div>
          <div className="wp-progress-track">
            <span className="wp-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </section>

      <div className="wp-two-col">
        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>Today&apos;s checklist</h2>
              <p>Check off each item as you finish it</p>
            </div>
          </div>

          {todayTasks.length > 0 ? (
            <div className="wp-list">
              <AnimatePresence initial={false}>
                {todayTasks.map((task) => (
                  <motion.div
                    layout
                    key={task.id}
                    className="wp-row"
                    initial={snapshot.preferences.reducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={snapshot.preferences.reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={APPLE_SPRING_SETTLE}
                  >
                    <div className="wp-row-main">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        aria-label={task.done ? `Mark ${task.title} incomplete` : `Mark ${task.title} complete`}
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 7,
                          border: task.done ? "1px solid var(--wp-cobalt)" : "1.5px solid var(--wp-border-strong)",
                          background: task.done ? "var(--wp-cobalt)" : "var(--wp-surface-strong)",
                          color: "#ffffff",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          flexShrink: 0,
                          transition: "background-color 140ms ease, transform 90ms ease-out",
                        }}
                      >
                        {task.done && <Check size={14} strokeWidth={2.5} />}
                      </button>
                      <div className="wp-row-text">
                        <strong
                          style={{
                            textDecoration: task.done ? "line-through" : "none",
                            opacity: task.done ? 0.58 : 1,
                            transition: "opacity 160ms ease",
                          }}
                        >
                          {task.title}
                        </strong>
                        <span>
                          {task.subject} · {task.priority} priority
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="wp-icon-btn danger"
                      onClick={() => deleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="wp-empty">
              <p>Your plan for today is clear. Add one specific study outcome to get started.</p>
              <button type="button" className="wp-btn wp-btn-secondary" onClick={openTaskModal}>
                <Plus size={15} /> Add task
              </button>
            </div>
          )}
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <section className="wp-card">
            <div className="wp-card-head">
              <div>
                <h2>Recommended study cadence</h2>
                <p>Pair tasks with focused timing</p>
              </div>
            </div>
            <div className="wp-list">
              <div className="wp-row">
                <div className="wp-row-text">
                  <strong>01. Focus block</strong>
                  <span>25–45 minutes · Single subject or chapter</span>
                </div>
                <Link to="/focus" className="wp-link-btn">
                  Start focus <ArrowRight size={14} />
                </Link>
              </div>
              <div className="wp-row">
                <div className="wp-row-text">
                  <strong>02. Short reset</strong>
                  <span>5 minutes · Step away from screens</span>
                </div>
              </div>
              <div className="wp-row">
                <div className="wp-row-text">
                  <strong>03. Log &amp; reflect</strong>
                  <span>Record minutes and confidence 1–5</span>
                </div>
              </div>
            </div>
          </section>

          {upcomingOrPast.length > 0 && (
            <section className="wp-card">
              <div className="wp-card-head">
                <div>
                  <h2>Other scheduled tasks</h2>
                  <p>Tasks outside today&apos;s date</p>
                </div>
              </div>
              <div className="wp-list">
                {upcomingOrPast.map((task) => (
                  <div className="wp-row" key={task.id}>
                    <div className="wp-row-text">
                      <strong>{task.title}</strong>
                      <span>
                        {task.subject} · {formatShortDate(task.due)} · {task.priority}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="wp-icon-btn danger"
                      onClick={() => deleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </motion.div>
  );
}
