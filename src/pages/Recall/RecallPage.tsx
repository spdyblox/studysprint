import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import {
  Check,
  ChevronRight,
  Eye,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from "react";
import {
  APPLE_SPRING_MOMENTUM,
  APPLE_SPRING_SETTLE,
  APPLE_SPRING_SNAPPY,
  FluidConfidencePicker,
  projectMomentum,
} from "@/components/MotionPrimitives";
import { useWorkspace } from "@/context/WorkspaceContext";
import { CONFIDENCE_LABELS, DEFAULT_SUBJECTS, SUBJECT_COLORS } from "@/utils/constants";
import { formatShortDate } from "@/utils/dates";

type RecallTab = "revision" | "flashcards";

export function RecallPage() {
  const {
    revisionQueue,
    addRevision,
    completeRevision,
    deleteRevision,
    flashcards,
    addFlashcard,
    reviewFlashcard,
    deleteFlashcard,
    snapshot,
  } = useWorkspace();

  const [tab, setTab] = useState<RecallTab>("revision");

  // Revision form
  const [revSubject, setRevSubject] = useState<string>("Mathematics");
  const [revTopic, setRevTopic] = useState<string>("");
  const [revConfidence, setRevConfidence] = useState<number>(3);
  const [revErrors, setRevErrors] = useState<Record<string, string>>({});
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewScore, setReviewScore] = useState<number>(4);

  // Flashcard study deck state
  const [cardFilterSubject, setCardFilterSubject] = useState<string>("All subjects");
  const [cardIndex, setCardIndex] = useState<number>(0);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [fcSubject, setFcSubject] = useState<string>("Mathematics");
  const [fcFront, setFcFront] = useState<string>("");
  const [fcBack, setFcBack] = useState<string>("");
  const [fcErrors, setFcErrors] = useState<Record<string, string>>({});

  const reducedMotion = snapshot.preferences.reducedMotion;

  const dueItems = [...revisionQueue.overdue, ...revisionQueue.dueToday];

  const visibleCards = useMemo(() => {
    if (cardFilterSubject === "All subjects") return flashcards;
    return flashcards.filter((c) => c.subject === cardFilterSubject);
  }, [flashcards, cardFilterSubject]);

  const activeCard = visibleCards.length > 0 ? visibleCards[cardIndex % visibleCards.length] : null;

  useEffect(() => {
    setFlipped(false);
  }, [activeCard?.id]);

  // Direct manipulation horizontal card swipe physics
  const dragX = useMotionValue(0);
  const dragRotate = useTransform(dragX, [-220, 0, 220], [-7, 0, 7]);
  const dragOpacity = useTransform(dragX, [-260, 0, 260], [0.65, 1, 0.65]);

  const swipeState = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    moved: boolean;
    samples: Array<{ x: number; t: number }>;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    moved: false,
    samples: [],
  });

  const advanceCard = (remembered: boolean) => {
    if (!activeCard) return;
    reviewFlashcard(activeCard.id, remembered);
    setFlipped(false);
    setCardIndex((prev) => (visibleCards.length > 1 ? (prev + 1) % visibleCards.length : 0));
  };

  const handleCardPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !activeCard) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragX.stop();
    swipeState.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX - dragX.get(),
      moved: false,
      samples: [{ x: dragX.get(), t: performance.now() }],
    };
  };

  const handleCardPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipeState.current;
    if (!s.active || s.pointerId !== e.pointerId) return;
    const dx = e.clientX - s.startX;
    if (Math.abs(dx) > 8) s.moved = true;
    if (!reducedMotion) {
      dragX.set(dx);
    }
    s.samples.push({ x: dx, t: performance.now() });
    if (s.samples.length > 6) s.samples.shift();
  };

  const handleCardPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipeState.current;
    if (!s.active || s.pointerId !== e.pointerId) return;
    s.active = false;
    s.pointerId = null;

    if (!s.moved) {
      setFlipped((v) => !v);
      return;
    }

    const latest = s.samples[s.samples.length - 1];
    const first = s.samples[0];
    const dt = Math.max(0.01, (latest.t - first.t) / 1000);
    const velocityX = (latest.x - first.x) / dt;
    const projected = dragX.get() + projectMomentum(velocityX, 0.996);

    if (Math.abs(projected) > 120) {
      const remembered = projected > 0;
      const flyTarget = remembered ? 360 : -360;
      animate(dragX, flyTarget, {
        type: "spring",
        bounce: 0,
        duration: 0.22,
        velocity: velocityX,
        onComplete: () => {
          dragX.set(0);
          advanceCard(remembered);
        },
      });
    } else {
      animate(dragX, 0, {
        ...APPLE_SPRING_MOMENTUM,
        velocity: velocityX,
      });
    }
  };

  const handleAddRevision = (e: FormEvent) => {
    e.preventDefault();
    const res = addRevision({
      subject: revSubject,
      topic: revTopic,
      confidence: revConfidence,
    });
    if (!res.ok) {
      setRevErrors(res.errors);
      return;
    }
    setRevTopic("");
    setRevErrors({});
  };

  const handleAddFlashcard = (e: FormEvent) => {
    e.preventDefault();
    const res = addFlashcard({
      subject: fcSubject,
      front: fcFront,
      back: fcBack,
    });
    if (!res.ok) {
      setFcErrors(res.errors);
      return;
    }
    setFcFront("");
    setFcBack("");
    setFcErrors({});
  };

  return (
    <motion.div
      className="wp-page"
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="wp-page-head">
        <div>
          <div className="wp-kicker">Fixed-interval retention</div>
          <h1>Recall &amp; Revision</h1>
          <p>
            Scheduled using transparent intervals (1d → 3d → 7d → 14d → 30d) based on your confidence ratings, paired with swipeable flashcards.
          </p>
        </div>

        <div className="wp-segmented" role="tablist" aria-label="Recall mode">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "revision"}
            className={tab === "revision" ? "active" : ""}
            onClick={() => setTab("revision")}
          >
            {tab === "revision" && (
              <motion.span
                layoutId="wp-recall-tab"
                className="wp-seg-thumb"
                transition={APPLE_SPRING_SNAPPY}
                aria-hidden="true"
              />
            )}
            Spaced Revision ({dueItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "flashcards"}
            className={tab === "flashcards" ? "active" : ""}
            onClick={() => setTab("flashcards")}
          >
            {tab === "flashcards" && (
              <motion.span
                layoutId="wp-recall-tab"
                className="wp-seg-thumb"
                transition={APPLE_SPRING_SNAPPY}
                aria-hidden="true"
              />
            )}
            Flashcards ({flashcards.length})
          </button>
        </div>
      </div>

      {tab === "revision" ? (
        <div className="wp-two-col">
          <section className="wp-card">
            <div className="wp-card-head">
              <div>
                <h2>Due &amp; upcoming queue</h2>
                <p>Complete a topic review to advance its next interval</p>
              </div>
            </div>

            {dueItems.length > 0 ? (
              <div className="wp-list">
                {dueItems.map((item) => {
                  const palette = SUBJECT_COLORS[item.subject] ?? {
                    cobalt: "var(--wp-cobalt)",
                    tint: "var(--wp-cobalt-soft)",
                    badge: "var(--wp-cobalt)",
                  };
                  const isReviewing = reviewingId === item.id;
                  return (
                    <div
                      key={item.id}
                      style={{
                        padding: "12px 0",
                        borderBottom: "1px solid var(--wp-border)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                        <div className="wp-row-main">
                          <span
                            className="wp-subject-dot"
                            style={{ background: palette.tint, color: palette.cobalt }}
                          >
                            {item.subject[0]}
                          </span>
                          <div className="wp-row-text">
                            <strong>{item.topic}</strong>
                            <span>
                              {item.subject} · Due {formatShortDate(item.nextReviewDate)} · Interval {item.intervalDays}d
                            </span>
                          </div>
                        </div>

                        <div className="wp-row-right">
                          <button
                            type="button"
                            className={`wp-btn ${isReviewing ? "wp-btn-secondary" : "wp-btn-primary"}`}
                            style={{ minHeight: 34, padding: "4px 12px", fontSize: "0.82rem" }}
                            onClick={() => {
                              if (isReviewing) {
                                setReviewingId(null);
                              } else {
                                setReviewingId(item.id);
                                setReviewScore(item.confidence);
                              }
                            }}
                          >
                            {isReviewing ? "Cancel" : "Review"}
                          </button>
                          <button
                            type="button"
                            className="wp-icon-btn danger"
                            onClick={() => deleteRevision(item.id)}
                            aria-label={`Delete ${item.topic}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {isReviewing && (
                        <div
                          style={{
                            padding: "12px",
                            borderRadius: 12,
                            background: "var(--wp-surface-subtle)",
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                          }}
                        >
                          <span style={{ fontSize: "0.82rem", fontWeight: 600 }}>
                            How confident do you feel now? ({reviewScore}/5 · {CONFIDENCE_LABELS[reviewScore]})
                          </span>
                          <FluidConfidencePicker
                            value={reviewScore}
                            onChange={setReviewScore}
                            reducedMotion={reducedMotion}
                          />
                          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                            <button
                              type="button"
                              className="wp-btn wp-btn-secondary"
                              style={{ minHeight: 34, padding: "4px 12px", fontSize: "0.82rem" }}
                              onClick={() => {
                                completeRevision(item.id, reviewScore);
                                setReviewingId(null);
                              }}
                            >
                              <Check size={14} /> Complete review
                            </button>
                            <button
                              type="button"
                              className="wp-btn wp-btn-primary"
                              style={{ minHeight: 34, padding: "4px 12px", fontSize: "0.82rem" }}
                              onClick={() => {
                                completeRevision(item.id, reviewScore, 20);
                                setReviewingId(null);
                              }}
                            >
                              Complete &amp; log 20m
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="wp-empty">
                <strong>No revisions due today</strong>
                <p>Add a topic on the right or review your upcoming schedule below.</p>
              </div>
            )}

            {revisionQueue.upcoming.length > 0 && (
              <div style={{ marginTop: 18 }}>
                <div className="wp-kicker" style={{ marginBottom: 6 }}>
                  Upcoming ({revisionQueue.upcoming.length})
                </div>
                <div className="wp-list">
                  {revisionQueue.upcoming.map((item) => (
                    <div className="wp-row" key={item.id}>
                      <div className="wp-row-text">
                        <strong>{item.topic}</strong>
                        <span>
                          {item.subject} · Scheduled {formatShortDate(item.nextReviewDate)} ({item.intervalDays}d interval)
                        </span>
                      </div>
                      <button
                        type="button"
                        className="wp-icon-btn danger"
                        onClick={() => deleteRevision(item.id)}
                        aria-label={`Delete ${item.topic}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="wp-card">
            <div className="wp-card-head">
              <div>
                <h2>Schedule a revision topic</h2>
                <p>Confidence 1–3 schedules for today; 4–5 sets a 3-day starter interval</p>
              </div>
            </div>

            <form onSubmit={handleAddRevision} noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <label className="wp-field">
                Subject
                <select
                  className="wp-select"
                  value={revSubject}
                  onChange={(e) => setRevSubject(e.target.value)}
                >
                  {DEFAULT_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="wp-field">
                Topic or concept
                <input
                  className="wp-input"
                  value={revTopic}
                  onChange={(e) => {
                    setRevTopic(e.target.value);
                    setRevErrors((p) => ({ ...p, topic: "" }));
                  }}
                  placeholder="e.g. Newton's Second Law & free-body diagrams"
                  maxLength={120}
                />
                {revErrors.topic && <span className="wp-field-error">{revErrors.topic}</span>}
              </label>

              <div className="wp-field">
                <span>
                  Starting confidence: <strong>{revConfidence} / 5</strong> · {CONFIDENCE_LABELS[revConfidence]}
                </span>
                <FluidConfidencePicker
                  value={revConfidence}
                  onChange={setRevConfidence}
                  reducedMotion={reducedMotion}
                />
              </div>

              <button type="submit" className="wp-btn wp-btn-primary" style={{ alignSelf: "flex-start" }}>
                <Plus size={15} /> Add to queue
              </button>
            </form>
          </section>
        </div>
      ) : (
        <div className="wp-two-col">
          <section className="wp-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="wp-card-head" style={{ marginBottom: 4 }}>
              <div>
                <h2>Practice deck</h2>
                <p>Tap card to flip · Drag left to repeat or right to confirm recall</p>
              </div>
              <select
                className="wp-select"
                style={{ width: "auto", minWidth: 140, minHeight: 36, padding: "4px 10px" }}
                value={cardFilterSubject}
                onChange={(e) => {
                  setCardFilterSubject(e.target.value);
                  setCardIndex(0);
                }}
                aria-label="Filter flashcards by subject"
              >
                <option value="All subjects">All subjects</option>
                {DEFAULT_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {activeCard ? (
              <>
                <div className="wp-flashcard-stage">
                  <motion.div
                    className="wp-flashcard-surface"
                    style={
                      reducedMotion
                        ? undefined
                        : { x: dragX, rotate: dragRotate, opacity: dragOpacity }
                    }
                    onPointerDown={handleCardPointerDown}
                    onPointerMove={handleCardPointerMove}
                    onPointerUp={handleCardPointerEnd}
                    onPointerCancel={handleCardPointerEnd}
                    whileTap={reducedMotion ? undefined : { scale: 0.99 }}
                    transition={APPLE_SPRING_SETTLE}
                    role="button"
                    tabIndex={0}
                    aria-label={flipped ? "Flashcard answer visible, press to show prompt" : "Flashcard prompt, press to reveal answer"}
                    onKeyDown={(e) => {
                      if (e.key === " " || e.key === "Enter") {
                        e.preventDefault();
                        setFlipped((v) => !v);
                      }
                    }}
                  >
                    <div className="wp-flashcard-label">
                      <span>
                        {activeCard.subject} · Card {(cardIndex % visibleCards.length) + 1} of {visibleCards.length}
                      </span>
                      <span>{flipped ? "Answer" : "Prompt"}</span>
                    </div>

                    {flipped ? (
                      <div className="wp-flashcard-answer">{activeCard.back}</div>
                    ) : (
                      <div className="wp-flashcard-prompt">{activeCard.front}</div>
                    )}

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.78rem", color: "var(--wp-ink-muted)" }}>
                      <span>Reviewed {activeCard.reviewCount} time{activeCard.reviewCount === 1 ? "" : "s"}</span>
                      <span>{flipped ? "Swipe right if recalled" : "Tap to reveal answer"}</span>
                    </div>
                  </motion.div>
                </div>

                <div style={{ display: "flex", gap: 8, justifyContent: "space-between", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="wp-btn wp-btn-secondary"
                    onClick={() => advanceCard(false)}
                  >
                    <RotateCcw size={15} /> Review again
                  </button>
                  <button
                    type="button"
                    className="wp-btn wp-btn-ghost"
                    onClick={() => setFlipped((v) => !v)}
                  >
                    <Eye size={15} /> {flipped ? "Show prompt" : "Reveal answer"}
                  </button>
                  <button
                    type="button"
                    className="wp-btn wp-btn-primary"
                    onClick={() => advanceCard(true)}
                  >
                    <Check size={15} /> Got it <ChevronRight size={14} />
                  </button>
                </div>
              </>
            ) : (
              <div className="wp-empty">
                <strong>No flashcards in this subject</strong>
                <p>Create your first question-and-answer card on the right to start active recall.</p>
              </div>
            )}
          </section>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <section className="wp-card">
              <div className="wp-card-head">
                <div>
                  <h2>Create flashcard</h2>
                  <p>Keep one clear question and one direct answer per card</p>
                </div>
              </div>

              <form onSubmit={handleAddFlashcard} noValidate style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <label className="wp-field">
                  Subject
                  <select
                    className="wp-select"
                    value={fcSubject}
                    onChange={(e) => setFcSubject(e.target.value)}
                  >
                    {DEFAULT_SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="wp-field">
                  Question or prompt
                  <input
                    className="wp-input"
                    value={fcFront}
                    onChange={(e) => {
                      setFcFront(e.target.value);
                      setFcErrors((p) => ({ ...p, front: "" }));
                    }}
                    placeholder="e.g. State Ohm's Law and its SI units"
                    maxLength={240}
                  />
                  {fcErrors.front && <span className="wp-field-error">{fcErrors.front}</span>}
                </label>

                <label className="wp-field">
                  Answer
                  <textarea
                    className="wp-textarea"
                    style={{ minHeight: 84 }}
                    value={fcBack}
                    onChange={(e) => {
                      setFcBack(e.target.value);
                      setFcErrors((p) => ({ ...p, back: "" }));
                    }}
                    placeholder="V = I × R (Voltage in Volts, Current in Amperes, Resistance in Ohms)"
                    maxLength={600}
                  />
                  {fcErrors.back && <span className="wp-field-error">{fcErrors.back}</span>}
                </label>

                <button type="submit" className="wp-btn wp-btn-primary" style={{ alignSelf: "flex-start" }}>
                  <Plus size={15} /> Add card
                </button>
              </form>
            </section>

            {visibleCards.length > 0 && (
              <section className="wp-card">
                <div className="wp-card-head">
                  <div>
                    <h2>Deck library ({visibleCards.length})</h2>
                    <p>Select any card to practice or remove it</p>
                  </div>
                </div>
                <div className="wp-list">
                  {visibleCards.map((card, i) => (
                    <div className="wp-row" key={card.id}>
                      <button
                        type="button"
                        onClick={() => setCardIndex(i)}
                        style={{
                          border: "none",
                          background: "transparent",
                          padding: 0,
                          textAlign: "left",
                          cursor: "pointer",
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        <div className="wp-row-text">
                          <strong>{card.front}</strong>
                          <span>
                            {card.subject} · Confidence {card.confidence}/5
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="wp-icon-btn danger"
                        onClick={() => deleteFlashcard(card.id)}
                        aria-label={`Delete flashcard ${card.front}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
