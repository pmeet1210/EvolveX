// frontend/src/components/train/SchedulePanel.jsx
// The "lyrics panel" — today's full exercise queue. A single highlight bar
// glides (transform, not opacity) between rows as the active exercise
// changes, same technique Apple Music uses for the current-lyric-line
// indicator. Reused as the content of WorkoutPlayer's Queue popover (see
// hideHeader below — the popover already shows its own label, so the
// panel's own header would be redundant there).

import React, { useEffect, useRef, useState } from 'react';

// Small SVG checkmark that draws in via stroke-dashoffset — same technique
// as the main transport button's check icon, so a row completing here reads
// as the same gesture as completing it from the player itself.
const RowCheck = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
    <path
      d="M4 12.5l5 5L20 7"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="schedule-row-check-path"
    />
  </svg>
);

const SchedulePanel = ({ dayLabel, exercises, activeIndex, onSelect, hideHeader }) => {
  const listRef = useRef(null);
  const rowRefs = useRef([]);
  const [highlightTop, setHighlightTop] = useState(0);
  const [highlightHeight, setHighlightHeight] = useState(0);
  const prevCompletedRef = useRef(new Set());
  const [justCompletedSlug, setJustCompletedSlug] = useState(null);

  useEffect(() => {
    const activeEl = rowRefs.current[activeIndex];
    const listEl = listRef.current;
    if (!activeEl || !listEl) return;
    const listRect = listEl.getBoundingClientRect();
    const rowRect = activeEl.getBoundingClientRect();
    setHighlightTop(rowRect.top - listRect.top + listEl.scrollTop);
    setHighlightHeight(rowRect.height);
    activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeIndex, exercises.length]);

  // Flags whichever row *just* flipped to completed so it gets a one-time
  // bounce instead of every completed row bouncing on every re-render.
  useEffect(() => {
    const nowCompleted = new Set(exercises.filter((e) => e.completed).map((e) => e.slug));
    const newlyDone = exercises.find((e) => e.completed && !prevCompletedRef.current.has(e.slug));
    if (newlyDone) {
      setJustCompletedSlug(newlyDone.slug);
      const t = setTimeout(() => setJustCompletedSlug(null), 450);
      prevCompletedRef.current = nowCompleted;
      return () => clearTimeout(t);
    }
    prevCompletedRef.current = nowCompleted;
  }, [exercises]);

  return (
    <div className="schedule-panel">
      {!hideHeader && (
        <div className="schedule-panel-header">
          <span className="section-number" style={{ marginBottom: 0 }}>TODAY'S QUEUE</span>
          <span className="schedule-panel-daylabel">{dayLabel}</span>
        </div>
      )}

      <div className="schedule-list" ref={listRef}>
        <div
          className="schedule-highlight"
          style={{ transform: `translateY(${highlightTop}px)`, height: highlightHeight }}
        />
        {exercises.map((ex, i) => (
          <button
            key={ex.slug}
            type="button"
            ref={(el) => (rowRefs.current[i] = el)}
            className={`schedule-row${i === activeIndex ? ' is-active' : ''}${ex.completed ? ' is-completed' : ''}${justCompletedSlug === ex.slug ? ' is-bouncing' : ''}`}
            onClick={() => onSelect(i)}
          >
            <span className="schedule-row-index">
              {ex.completed ? <RowCheck /> : i + 1}
            </span>
            <span className="schedule-row-text">
              <span className="schedule-row-name">{ex.name}</span>
              <span className="schedule-row-meta">{ex.sets} × {ex.reps}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default SchedulePanel;

