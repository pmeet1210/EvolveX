// frontend/src/components/dashboard/ActivityBarChart.jsx
// Custom SVG bar chart — no chart library. Bars grow from baseline on mount
// (staggered), hovered bar scales + brightens + shows a floating tooltip,
// others dim.
import React, { useEffect, useRef, useState } from 'react';
import { useChartHover } from '../../hooks/useChartHover';

const WIDTH = 300;
const HEIGHT = 150;
const BAR_W = 24;
const GAP = (WIDTH - BAR_W * 7) / 8;

const ActivityBarChart = ({ bars }) => {
  const { activeIndex, onEnter, onLeave } = useChartHover();
  const [mounted, setMounted] = useState(false);
  const ref = useRef(null);
  const wrapRef = useRef(null);
  const [tooltipPos, setTooltipPos] = useState(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setTimeout(() => setMounted(true), 150);
            io.disconnect();
          }
        });
      },
      { threshold: 0.3 }
    );
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  const handleEnter = (i, e) => {
    onEnter(i);
    const wrapRect = wrapRef.current?.getBoundingClientRect();
    const svgRect = ref.current?.getBoundingClientRect();
    if (wrapRect && svgRect) {
      const x = e.currentTarget.getBoundingClientRect().left - wrapRect.left + e.currentTarget.getBoundingClientRect().width / 2;
      const y = e.currentTarget.getBoundingClientRect().top - wrapRect.top;
      setTooltipPos({ x, y });
    }
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <svg ref={ref} viewBox={`0 0 ${WIDTH} ${HEIGHT + 24}`} width="100%" height={HEIGHT + 24}>
        {bars.map((b, i) => {
          const x = GAP + i * (BAR_W + GAP);
          const fullH = (b.percent / 100) * HEIGHT;
          const h = mounted ? fullH : 0;
          const y = HEIGHT - h;
          const isActive = activeIndex === i;
          const dim = activeIndex !== null && !isActive;
          return (
            <g
              key={b.date}
              className="bar-chip"
              onMouseEnter={(e) => handleEnter(i, e)}
              onMouseLeave={() => {
                onLeave();
                setTooltipPos(null);
              }}
              style={{ transitionDelay: `${i * 60}ms` }}
            >
              <rect className="bar-track" x={x} y={0} width={BAR_W} height={HEIGHT} rx={BAR_W / 2} />
              <rect
                x={x}
                y={y}
                width={BAR_W}
                height={h}
                rx={BAR_W / 2}
                fill={isActive ? '#a8ecc0' : '#8de0a8'}
                opacity={dim ? 0.45 : 1}
                style={{
                  transition: `height 1.1s cubic-bezier(.16,1,.3,1) ${i * 70}ms, y 1.1s cubic-bezier(.16,1,.3,1) ${i * 70}ms, opacity .35s, fill .35s`,
                  transformOrigin: `${x + BAR_W / 2}px ${HEIGHT}px`,
                  transform: isActive ? 'scaleX(1.12)' : 'scaleX(1)',
                }}
              />
              <text x={x + BAR_W / 2} y={HEIGHT + 18} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,.5)">
                {b.day}
              </text>
            </g>
          );
        })}
      </svg>
      {activeIndex !== null && tooltipPos && (
        <div className="chart-tooltip" style={{ left: tooltipPos.x, top: tooltipPos.y }}>
          {bars[activeIndex].day}: <strong>{bars[activeIndex].percent}%</strong> of step goal
        </div>
      )}
    </div>
  );
};

export default ActivityBarChart;
