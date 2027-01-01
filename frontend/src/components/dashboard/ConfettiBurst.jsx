// frontend/src/components/dashboard/ConfettiBurst.jsx
// Fires once when mounted — 14 small pieces flying outward from center,
// then calls onDone so the parent can unmount it. Pure CSS, no canvas.
import React, { useEffect, useMemo } from 'react';

const COLORS = ['#8de0a8', '#e0c750', '#4a90e2', '#ffffff'];

const ConfettiBurst = ({ onDone }) => {
  const pieces = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
        const dist = 46 + Math.random() * 34;
        return {
          id: i,
          cx: `${Math.cos(angle) * dist}px`,
          cy: `${Math.sin(angle) * dist}px`,
          cr: `${Math.random() * 360}deg`,
          color: COLORS[i % COLORS.length],
          delay: Math.random() * 0.1,
        };
      }),
    []
  );

  useEffect(() => {
    const t = setTimeout(() => onDone && onDone(), 1000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="confetti-wrap">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            background: p.color,
            '--cx': p.cx,
            '--cy': p.cy,
            '--cr': p.cr,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
};

export default ConfettiBurst;
