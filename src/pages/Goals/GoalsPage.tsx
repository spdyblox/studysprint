import { motion } from "framer-motion";
import { Calendar, Check, Flame, Minus, Plus, Target } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { addDaysToKey, formatMinutes, formatShortDate, todayKey, toLocalDateKey } from "@/utils/dates";

export function GoalsPage() {
  const { snapshot, weeklyProgress, streak, updatePreferences } = useWorkspace();
  const { weeklyGoal, dailyGoal } = snapshot.preferences;

  const currentToday = todayKey();
  const heatmapDays = Array.from({ length: 35 }, (_, i) => {
    const key = addDaysToKey(currentToday, -(34 - i));
    const minutes = snapshot.sessions
      .filter((s) => toLocalDateKey(s.date) === key)
      .reduce((sum, s) => sum + s.minutes, 0);
    const level = minutes === 0 ? 0 : minutes < 30 ? 1 : minutes < 60 ? 2 : 3;
    return { key, minutes, level };
  });

  const milestones = [
    {
      title: "First study block",
      description: "Recorded at least one study session",
      earned: snapshot.sessions.length > 0,
    },
    {
      title: "Three-day rhythm",
      description: "Studied on three consecutive calendar days",
      earned: streak >= 3,
    },
    {
      title: "Weekly goal reached",
      description: `Logged ${weeklyGoal}h within the rolling 7-day window`,
      earned: weeklyProgress.weekMinutes >= weeklyGoal * 60,
    },
  ];

  return (
    <motion.div
      className="wp-page"
      initial={snapshot.preferences.reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="wp-page-head">
        <div>
          <div className="wp-kicker">Consistency over intensity</div>
          <h1>Goals &amp; Streaks</h1>
          <p>Tune your rolling 7-day target and review your 35-day consistency map.</p>
        </div>
      </div>

      <div className="wp-three-col">
        <section className="wp-card">
          <div className="wp-kicker">Rolling 7-day goal</div>
          <div className="wp-kpi-value wp-tabular" style={{ marginTop: 6, marginBottom: 12 }}>
            {formatMinutes(weeklyProgress.weekMinutes)}
            <small> / {weeklyGoal}h</small>
          </div>
          <div className="wp-progress-track">
            <span
              className="wp-progress-fill"
              style={{ width: `${Math.min(100, weeklyProgress.percent)}%` }}
            />
          </div>
          <div
            className="wp-tabular"
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 10,
              fontSize: "0.82rem",
              color: "var(--wp-ink-muted)",
            }}
          >
            <span>{formatMinutes(weeklyProgress.remainingMinutes)} remaining</span>
            <strong style={{ color: "var(--wp-ink)" }}>{weeklyProgress.percent}%</strong>
          </div>
        </section>

        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>Weekly hours target</h2>
              <p>Hours across rolling 7 days</p>
            </div>
            <span className="wp-kpi-icon">
              <Target size={16} />
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <button
              type="button"
              className="wp-icon-btn"
              onClick={() => updatePreferences({ weeklyGoal: Math.max(1, weeklyGoal - 1) })}
              aria-label="Decrease weekly goal hours"
            >
              <Minus size={16} />
            </button>
            <strong className="wp-tabular" style={{ fontSize: "1.4rem", fontFamily: "var(--wp-font-display)" }}>
              {weeklyGoal} hours
            </strong>
            <button
              type="button"
              className="wp-icon-btn"
              onClick={() => updatePreferences({ weeklyGoal: Math.min(50, weeklyGoal + 1) })}
              aria-label="Increase weekly goal hours"
            >
              <Plus size={16} />
            </button>
          </div>
        </section>

        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>Daily target</h2>
              <p>Minutes per day cadence</p>
            </div>
            <span className="wp-kpi-icon emerald">
              <Calendar size={16} />
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <button
              type="button"
              className="wp-icon-btn"
              onClick={() => updatePreferences({ dailyGoal: Math.max(15, dailyGoal - 15) })}
              aria-label="Decrease daily goal minutes"
            >
              <Minus size={16} />
            </button>
            <strong className="wp-tabular" style={{ fontSize: "1.4rem", fontFamily: "var(--wp-font-display)" }}>
              {dailyGoal} min
            </strong>
            <button
              type="button"
              className="wp-icon-btn"
              onClick={() => updatePreferences({ dailyGoal: Math.min(360, dailyGoal + 15) })}
              aria-label="Increase daily goal minutes"
            >
              <Plus size={16} />
            </button>
          </div>
        </section>
      </div>

      <div className="wp-two-col">
        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>35-day consistency map</h2>
              <p>Each cell represents one local calendar day</p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "0.75rem", color: "var(--wp-ink-muted)" }}>
              <span>Less</span>
              <span className="wp-heat-cell" style={{ width: 12, height: 12 }} />
              <span className="wp-heat-cell h1" style={{ width: 12, height: 12 }} />
              <span className="wp-heat-cell h2" style={{ width: 12, height: 12 }} />
              <span className="wp-heat-cell h3" style={{ width: 12, height: 12 }} />
              <span>More</span>
            </div>
          </div>

          <div
            className="wp-heatmap"
            role="img"
            aria-label={`35-day consistency heatmap. Current streak: ${streak} days.`}
          >
            {heatmapDays.map((day) => (
              <span
                key={day.key}
                className={`wp-heat-cell ${day.level ? `h${day.level}` : ""}`}
                title={`${formatShortDate(day.key)} · ${formatMinutes(day.minutes)}`}
              />
            ))}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 10,
              fontSize: "0.78rem",
              color: "var(--wp-ink-muted)",
            }}
          >
            <span>{formatShortDate(heatmapDays[0].key)}</span>
            <span>Today ({formatShortDate(currentToday)})</span>
          </div>
        </section>

        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>Milestones</h2>
              <p>Earned directly from saved study history</p>
            </div>
            <span className="wp-kpi-icon gold">
              <Flame size={16} />
            </span>
          </div>
          <div className="wp-list">
            {milestones.map((m) => (
              <div className="wp-row" key={m.title}>
                <div className="wp-row-main">
                  <span
                    className="wp-kpi-icon"
                    style={{
                      background: m.earned ? "var(--wp-emerald-soft)" : "var(--wp-surface-subtle)",
                      color: m.earned ? "var(--wp-emerald)" : "var(--wp-ink-muted)",
                    }}
                  >
                    <Check size={15} />
                  </span>
                  <div className="wp-row-text">
                    <strong>{m.title}</strong>
                    <span>{m.description}</span>
                  </div>
                </div>
                <strong
                  style={{
                    fontSize: "0.8rem",
                    color: m.earned ? "var(--wp-emerald)" : "var(--wp-ink-muted)",
                  }}
                >
                  {m.earned ? "Earned" : "In progress"}
                </strong>
              </div>
            ))}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
