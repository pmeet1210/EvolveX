// frontend/src/components/dashboard/ChallengesList.jsx
// Rows are click-to-increment now (was read-only). Completing a challenge
// fires confetti + a badge pop + a success haptic pulse.
import React, { useState } from 'react';
import ConfettiBurst from './ConfettiBurst';
import { haptic, HAPTIC } from '../../hooks/useHaptics';

const RING_R = 16;
const CIRC = 2 * Math.PI * RING_R;

const ChallengeRing = ({ pct }) => (
  <svg width="38" height="38" viewBox="0 0 38 38" className="challenge-ring">
    <circle cx="19" cy="19" r={RING_R} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="4" />
    <circle
      cx="19"
      cy="19"
      r={RING_R}
      fill="none"
      stroke="#8de0a8"
      strokeWidth="4"
      strokeLinecap="round"
      strokeDasharray={CIRC}
      strokeDashoffset={CIRC * (1 - Math.min(1, pct))}
      transform="rotate(-90 19 19)"
      style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.16,1,.3,1)' }}
    />
  </svg>
);

const ChallengesList = ({ challenges, onIncrement }) => {
  const [burstId, setBurstId] = useState(null);
  const [justCompleted, setJustCompleted] = useState(null);

  const handleClick = (c) => {
    if (c.status === 'complete' || !onIncrement) return;
    const wasComplete = c.currentValue + 1 >= c.targetValue;
    onIncrement(c);
    if (wasComplete) {
      haptic(HAPTIC.complete);
      setBurstId(c.id);
      setJustCompleted(c.id);
      setTimeout(() => setJustCompleted(null), 1600);
    } else {
      haptic(HAPTIC.tap);
    }
  };

  return (
    <div>
      {challenges.map((c) => {
        const pct = c.targetValue > 0 ? c.currentValue / c.targetValue : 0;
        return (
          <div
            key={c.id}
            className="challenge-row"
            style={{ position: 'relative', cursor: c.status === 'complete' ? 'default' : 'pointer' }}
            onClick={() => handleClick(c)}
          >
            {burstId === c.id && <ConfettiBurst onDone={() => setBurstId(null)} />}
            <ChallengeRing pct={pct} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                {c.title}
                {justCompleted === c.id && <span className="achieve-pop">✓</span>}
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,.5)', marginTop: 2 }}>
                {c.currentValue}/{c.targetValue} {c.unit}
              </div>
            </div>
            <span className={`challenge-status ${c.status}`}>{c.status === 'complete' ? 'Complete' : 'Ongoing'}</span>
          </div>
        );
      })}
    </div>
  );
};

export default ChallengesList;
