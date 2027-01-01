// frontend/src/components/train/RestTimer.jsx
// Fires between exercises only when the just-completed one has
// restRequired = true (compound lifts, machines — see backend seed).
// A draining ring (same stroke-dashoffset technique as ProgressRing) plus a
// slow breathing pulse behind it — calm, not busy, reusing the ambient
// motion language already established elsewhere in the app rather than
// introducing a new animation idiom.

import React, { useEffect, useRef, useState } from 'react';
import MagneticButton from '../common/MagneticButton';
import { haptic, HAPTIC } from '../../hooks/useHaptics';

const SIZE = 220;
const CENTER = SIZE / 2;
const RADIUS = 96;
const STROKE = 6;

const RestTimer = ({ seconds, nextExerciseName, onDone, onSkip }) => {
  const [remaining, setRemaining] = useState(seconds);
  const total = useRef(seconds);
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(intervalRef.current);
          onDone();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const adjust = (delta) => {
    haptic(HAPTIC.tap);
    setRemaining((r) => {
      const next = Math.max(5, r + delta);
      total.current = Math.max(total.current, next);
      return next;
    });
  };

  const circumference = 2 * Math.PI * RADIUS;
  const pct = remaining / total.current;

  return (
    <div className="tglass rest-timer">
      <div className="glass-mask">
        <div className="glass-fill liquid-distort" />
        <div className="glass-caustic-layer" />
      </div>
      <div className="glass-meniscus" />
      <div className="tglass-content">
        <div className="rest-timer-eyebrow">REST</div>

        <div className="rest-timer-ring-wrap">
          <div className="rest-timer-breath" />
          <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
            <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth={STROKE} />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={RADIUS}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - pct)}
              transform={`rotate(-90 ${CENTER} ${CENTER})`}
              style={{ transition: 'stroke-dashoffset 1s linear' }}
            />
          </svg>
          <div className={`rest-timer-count${remaining <= 3 && remaining > 0 ? ' is-final' : ''}`} key={remaining}>
            {remaining}
          </div>
        </div>

        <div className="rest-timer-next">Up next: <strong>{nextExerciseName}</strong></div>

        <div className="rest-timer-controls">
          <button type="button" className="rest-adjust-btn liquid-press" onClick={() => adjust(-15)} aria-label="Subtract 15 seconds">
            −15s
          </button>
          <MagneticButton className="btn btn-s" onClick={() => { haptic(HAPTIC.tap); onSkip(); }}>
            Skip Rest
          </MagneticButton>
          <button type="button" className="rest-adjust-btn liquid-press" onClick={() => adjust(15)} aria-label="Add 15 seconds">
            +15s
          </button>
        </div>
      </div>
    </div>
  );
};

export default RestTimer;


