// frontend/src/components/dashboard/OutputCard.jsx
import React from 'react';
import { useCountUp } from '../../hooks/useCountUp';

const tagFor = (weeklyKgDelta, goal) => {
  if (goal === 'lose_fat' && weeklyKgDelta < 0) return 'On track';
  if (goal === 'build_muscle' && weeklyKgDelta > 0) return 'On track';
  if (goal === 'maintain' && Math.abs(weeklyKgDelta) < 0.1) return 'Stable';
  return 'Adjusting';
};

const OutputCard = ({ weeklyKgDelta, goal }) => {
  const absVal = Math.abs(weeklyKgDelta);
  const animatedTenths = useCountUp(Math.round(absVal * 100), true, 1800, 'quint');
  const displayVal = (animatedTenths / 100).toFixed(2);
  const direction = weeklyKgDelta < 0 ? 'Loss' : weeklyKgDelta > 0 ? 'Gain' : 'Change';

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div className="stat-pill-icon" style={{ width: 42, height: 42, fontSize: 18 }}>
          ⚖️
        </div>
        <div>
          <div style={{ fontFamily: "'Bricolage Grotesque',sans-serif", fontWeight: 800, fontSize: 20 }}>
            {displayVal} Kg
          </div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,.5)' }}>Weekly {direction} Projection</div>
        </div>
      </div>
      <span className="output-badge" style={{ marginTop: 12, display: 'inline-block' }}>
        {tagFor(weeklyKgDelta, goal)}
      </span>
    </div>
  );
};

export default OutputCard;
