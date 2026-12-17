import { motion } from "framer-motion";
import { Download, Trash2, Upload } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";

export function SettingsPage() {
  const { snapshot, updatePreferences, exportBackup, importBackup, clearSampleData } = useWorkspace();
  const { dark, reducedMotion, reducedTransparency, soundEffects, weeklyGoal, dailyGoal, examDate } =
    snapshot.preferences;

  return (
    <motion.div
      className="wp-page"
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="wp-page-head">
        <div>
          <div className="wp-kicker">Workspace preferences</div>
          <h1>Settings</h1>
          <p>Adjust appearance, accessibility, causal audio, goals, and local JSON backups.</p>
        </div>
      </div>

      <div className="wp-three-col">
        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>Appearance &amp; Accessibility</h2>
              <p>Tune contrast, glass, audio, and motion</p>
            </div>
          </div>

          <div className="wp-list">
            <div className="wp-row">
              <div className="wp-row-text">
                <strong>Dark appearance</strong>
                <span>Warm midnight backdrop &amp; surfaces</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={dark}
                className={`wp-btn ${dark ? "wp-btn-primary" : "wp-btn-secondary"}`}
                style={{ minHeight: 34, padding: "4px 12px" }}
                onClick={() => updatePreferences({ dark: !dark })}
              >
                {dark ? "On" : "Off"}
              </button>
            </div>

            <div className="wp-row">
              <div className="wp-row-text">
                <strong>Reduce motion</strong>
                <span>Pause shader motion &amp; transitions</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reducedMotion}
                className={`wp-btn ${reducedMotion ? "wp-btn-primary" : "wp-btn-secondary"}`}
                style={{ minHeight: 34, padding: "4px 12px" }}
                onClick={() => updatePreferences({ reducedMotion: !reducedMotion })}
              >
                {reducedMotion ? "On" : "Off"}
              </button>
            </div>

            <div className="wp-row">
              <div className="wp-row-text">
                <strong>Reduce transparency</strong>
                <span>Use solid ivory instead of Liquid Glass blur</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reducedTransparency}
                className={`wp-btn ${reducedTransparency ? "wp-btn-primary" : "wp-btn-secondary"}`}
                style={{ minHeight: 34, padding: "4px 12px" }}
                onClick={() => updatePreferences({ reducedTransparency: !reducedTransparency })}
              >
                {reducedTransparency ? "On" : "Off"}
              </button>
            </div>

            <div className="wp-row">
              <div className="wp-row-text">
                <strong>Completion chimes</strong>
                <span>Subtle audio feedback on saves &amp; focus end</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={soundEffects}
                className={`wp-btn ${soundEffects ? "wp-btn-primary" : "wp-btn-secondary"}`}
                style={{ minHeight: 34, padding: "4px 12px" }}
                onClick={() => updatePreferences({ soundEffects: !soundEffects })}
              >
                {soundEffects ? "On" : "Off"}
              </button>
            </div>
          </div>
        </section>

        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>Study targets</h2>
              <p>Updates dashboard goals &amp; alerts immediately</p>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <label className="wp-field">
              Weekly goal (hours, rolling 7 days)
              <input
                className="wp-input wp-tabular"
                type="number"
                min={1}
                max={50}
                value={weeklyGoal}
                onChange={(e) =>
                  updatePreferences({
                    weeklyGoal: Math.max(1, Math.min(50, Math.round(Number(e.target.value) || 1))),
                  })
                }
              />
            </label>

            <label className="wp-field">
              Daily target (minutes)
              <input
                className="wp-input wp-tabular"
                type="number"
                min={15}
                max={360}
                step={15}
                value={dailyGoal}
                onChange={(e) =>
                  updatePreferences({
                    dailyGoal: Math.max(15, Math.min(360, Math.round(Number(e.target.value) || 15))),
                  })
                }
              />
            </label>

            <label className="wp-field">
              Exam target date
              <input
                className="wp-input wp-tabular"
                type="date"
                value={examDate}
                onChange={(e) => updatePreferences({ examDate: e.target.value })}
              />
            </label>
          </div>
        </section>

        <section className="wp-card">
          <div className="wp-card-head">
            <div>
              <h2>Local data &amp; backups</h2>
              <p>Stored exclusively in browser localStorage</p>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <button type="button" className="wp-btn wp-btn-secondary" onClick={exportBackup}>
              <Download size={15} /> Export JSON backup
            </button>

            <label className="wp-btn wp-btn-secondary" style={{ cursor: "pointer" }}>
              <Upload size={15} /> Import JSON backup
              <input
                type="file"
                accept="application/json,.json"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) importBackup(file);
                  e.target.value = "";
                }}
              />
            </label>

            {snapshot.showSample && (
              <button
                type="button"
                className="wp-btn wp-btn-ghost"
                onClick={clearSampleData}
                style={{ color: "var(--wp-crimson)" }}
              >
                <Trash2 size={15} /> Remove sample records
              </button>
            )}
          </div>
        </section>
      </div>
    </motion.div>
  );
}
