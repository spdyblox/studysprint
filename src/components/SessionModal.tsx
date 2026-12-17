import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FluidConfidencePicker, FluidSheet } from "@/components/MotionPrimitives";
import { useWorkspace } from "@/context/WorkspaceContext";
import { CONFIDENCE_LABELS, DEFAULT_SUBJECTS, STUDY_MODES } from "@/utils/constants";
import { todayKey, toLocalDateKey } from "@/utils/dates";

export function SessionModal() {
  const {
    sessionModalOpen,
    editingSession,
    prefilledSubject,
    prefilledMinutes,
    closeSessionModal,
    saveSession,
    snapshot,
  } = useWorkspace();

  const [subject, setSubject] = useState<string>("Mathematics");
  const [mode, setMode] = useState<string>("Practice");
  const [topic, setTopic] = useState<string>("");
  const [minutes, setMinutes] = useState<string>("45");
  const [confidence, setConfidence] = useState<number>(3);
  const [date, setDate] = useState<string>(todayKey());
  const [errors, setErrors] = useState<Record<string, string>>({});

  const topicRef = useRef<HTMLInputElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (sessionModalOpen) {
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      if (editingSession) {
        setSubject(editingSession.subject);
        setMode(editingSession.mode);
        setTopic(editingSession.topic);
        setMinutes(String(editingSession.minutes));
        setConfidence(editingSession.confidence);
        setDate(toLocalDateKey(editingSession.date));
      } else {
        setSubject(prefilledSubject || "Mathematics");
        setMode("Practice");
        setTopic("");
        setMinutes(prefilledMinutes ? String(prefilledMinutes) : "45");
        setConfidence(3);
        setDate(todayKey());
      }
      setErrors({});
      requestAnimationFrame(() => topicRef.current?.focus());
    } else if (restoreFocusRef.current) {
      restoreFocusRef.current.focus?.();
      restoreFocusRef.current = null;
    }
  }, [sessionModalOpen, editingSession, prefilledSubject, prefilledMinutes]);

  useEffect(() => {
    if (!sessionModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeSessionModal();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [sessionModalOpen, closeSessionModal]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = saveSession({
      id: editingSession?.id,
      subject,
      topic,
      minutes,
      confidence,
      mode,
      date,
    });
    if (!res.ok) {
      setErrors(res.errors);
    }
  };

  return (
    <AnimatePresence>
      {sessionModalOpen && (
        <motion.div
          className="wp-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeSessionModal();
          }}
        >
          <FluidSheet
            open={sessionModalOpen}
            onClose={closeSessionModal}
            className="wp-modal wp-liquid-overlay"
            ariaLabelledBy="session-modal-title"
            reducedMotion={snapshot.preferences.reducedMotion}
          >
            <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div className="wp-modal-head">
                <div>
                  <div className="wp-kicker">{editingSession ? "Edit session" : "Log study session"}</div>
                  <h2 id="session-modal-title">
                    {editingSession ? "Update study entry" : "Record a study block"}
                  </h2>
                  <p>Track duration, date, and your confidence rating from 1 to 5.</p>
                </div>
                <button
                  type="button"
                  className="wp-icon-btn"
                  onClick={closeSessionModal}
                  aria-label="Close session dialog"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="wp-form-grid">
                <label className="wp-field">
                  Subject
                  <select
                    className="wp-select"
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      setErrors((prev) => ({ ...prev, subject: "" }));
                    }}
                  >
                    {DEFAULT_SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {errors.subject && <span className="wp-field-error">{errors.subject}</span>}
                </label>

                <label className="wp-field">
                  Study mode
                  <select
                    className="wp-select"
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                  >
                    {STUDY_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  {errors.mode && <span className="wp-field-error">{errors.mode}</span>}
                </label>

                <label className="wp-field span-2">
                  Topic or chapter
                  <input
                    ref={topicRef}
                    className="wp-input"
                    value={topic}
                    onChange={(e) => {
                      setTopic(e.target.value);
                      setErrors((prev) => ({ ...prev, topic: "" }));
                    }}
                    placeholder="e.g. Quadratic equations, Cellular respiration"
                    maxLength={120}
                  />
                  {errors.topic && <span className="wp-field-error">{errors.topic}</span>}
                </label>

                <label className="wp-field">
                  Duration (minutes)
                  <input
                    className="wp-input wp-tabular"
                    type="number"
                    min={1}
                    max={1440}
                    step={1}
                    value={minutes}
                    onChange={(e) => {
                      setMinutes(e.target.value);
                      setErrors((prev) => ({ ...prev, minutes: "" }));
                    }}
                  />
                  {errors.minutes && <span className="wp-field-error">{errors.minutes}</span>}
                </label>

                <label className="wp-field">
                  Study date
                  <input
                    className="wp-input wp-tabular"
                    type="date"
                    max={todayKey()}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setErrors((prev) => ({ ...prev, date: "" }));
                    }}
                  />
                  {errors.date && <span className="wp-field-error">{errors.date}</span>}
                </label>

                <div className="wp-field span-2">
                  <span>
                    Confidence: <strong>{confidence} / 5</strong> · {CONFIDENCE_LABELS[confidence]}
                  </span>
                  <FluidConfidencePicker
                    value={confidence}
                    onChange={setConfidence}
                    reducedMotion={snapshot.preferences.reducedMotion}
                  />
                  {errors.confidence && <span className="wp-field-error">{errors.confidence}</span>}
                </div>
              </div>

              <div className="wp-modal-actions">
                <button type="button" className="wp-btn wp-btn-secondary" onClick={closeSessionModal}>
                  Cancel
                </button>
                <button type="submit" className="wp-btn wp-btn-primary">
                  <span>{editingSession ? "Save changes" : "Save session"}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </form>
          </FluidSheet>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
