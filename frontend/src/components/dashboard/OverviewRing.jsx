// frontend/src/components/dashboard/OverviewRing.jsx
// Multi-segment radial ring (calories / protein / carbs) — same
// stroke-dashoffset draw-on-scroll technique as PostLoginHomePage's trackRing,
// extended to 3 concentric segments with hover-expand + a floating tooltip.
import React, { useEffect, useRef, useState } from 'react';

const SIZE = 180;
const CENTER = SIZE / 2;
const RADII = [64, 50, 36];
const COLORS = ['#e0c750', '#8de0a8', 'rgba(255,255,255,.4)'];
const LABELS = ['Calories', 'Protein', 'Carbs'];

const OverviewRing = ({ segments }) => {
  const [drawn, setDrawn] = useState(false);
  const [hoverIdx, setHoverIdx] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setTimeout(() => setDrawn(true), 200);
            io.disconnect();
          }
        });
      },
      { threshold: 0.3 }
    );
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  const active = hoverIdx !== null ? segments[hoverIdx] : null;

  return (
    <div style={{ position: 'relative', width: SIZE, height: SIZE }} ref={ref}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        {RADII.map((r, i) => {
          const circumference = 2 * Math.PI * r;
          const pct = Math.min(1, segments[i].value / segments[i].target);
          const isActive = hoverIdx === i;
          const strokeWidth = isActive ? 13 : 9;
          return (
            <g key={i}>
              <circle cx={CENTER} cy={CENTER} r={r} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth={strokeWidth} />
              <circle
                cx={CENTER}
                cy={CENTER}
                r={r}
                fill="none"
                stroke={COLORS[i]}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={drawn ? circumference * (1 - pct) : circumference}
                transform={`rotate(-90 ${CENTER} ${CENTER})`}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                style={{
                  cursor: 'pointer',
                  transition: `stroke-dashoffset 1.6s cubic-bezier(.16,1,.3,1) ${i * 180}ms, stroke-width .3s cubic-bezier(.16,1,.3,1)`,
                }}
              />
            </g>
          );
        })}
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <div style={{ fontFamily: "'Bricolage Grotesque',sans-serif", fontWeight: 800, fontSize: 26 }}>
          {active
            ? `${Math.round((active.value / active.target) * 100)}%`
            : `${Math.round((segments.reduce((s, x) => s + x.value / x.target, 0) / segments.length) * 100)}%`}
        </div>
        <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,.5)', marginTop: 2 }}>
          {active ? `${active.value}${active.unit} ${LABELS[hoverIdx]}` : 'Today'}
        </div>
      </div>
      {active && (
        <div className="chart-tooltip" style={{ left: SIZE / 2, top: -6 }}>
          {LABELS[hoverIdx]}: <strong>{active.value}{active.unit}</strong> / {active.target}{active.unit}
        </div>
      )}
    </div>
  );
};

export default OverviewRing;
