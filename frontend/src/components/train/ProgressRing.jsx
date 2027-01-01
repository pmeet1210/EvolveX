// frontend/src/components/train/ProgressRing.jsx
// Single-segment version of dashboard/OverviewRing's stroke-dashoffset
// technique — shows "3/6" style session progress for today's workout.
// size prop lets it shrink to fit inline in WorkoutPlayer's HUD bar
// (30px) without needing a second, near-duplicate ring component.
import React, { useEffect, useRef, useState } from 'react';

const ProgressRing = ({ completed, total, size = 56 }) => {
  const [drawn, setDrawn] = useState(false);
  const [pulsing, setPulsing] = useState(false);
  const prevCompleted = useRef(completed);
  const center = size / 2;
  const stroke = size <= 34 ? 3 : 5;
  const radius = center - stroke * 2;
  const pct = total > 0 ? completed / total : 0;
  const circumference = 2 * Math.PI * radius;
  const isCompact = size <= 34;

  useEffect(() => {
    const t = setTimeout(() => setDrawn(true), 80);
    return () => clearTimeout(t);
  }, []);

  // A quick scale-pop whenever the completed count actually increases —
  // gives the ring a moment of life instead of just quietly redrawing.
  useEffect(() => {
    if (completed > prevCompleted.current) {
      setPulsing(true);
      const t = setTimeout(() => setPulsing(false), 420);
      prevCompleted.current = completed;
      return () => clearTimeout(t);
    }
    prevCompleted.current = completed;
  }, [completed]);

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        animation: pulsing ? 'ringPulse 420ms cubic-bezier(.34,1.56,.64,1)' : 'none',
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={center} cy={center} r={radius} fill="none" stroke="rgba(255,255,255,.09)" strokeWidth={stroke} />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={drawn ? circumference * (1 - pct) : circumference}
          transform={`rotate(-90 ${center} ${center})`}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.16,1,.3,1)' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: "'Bricolage Grotesque',sans-serif",
          fontWeight: 800,
          fontSize: isCompact ? 9 : 12,
        }}
      >
        {completed}/{total}
      </div>
    </div>
  );
};

export default ProgressRing;

