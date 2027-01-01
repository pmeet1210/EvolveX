// frontend/src/components/dashboard/WaterWaveStat.jsx
// Liquid-fill water card — click the number to log today's intake in place.
import React, { useState } from 'react';
import { haptic, HAPTIC } from '../../hooks/useHaptics';

const WaterWaveStat = ({ currentMl, targetMl, onLogWater }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(currentMl);
  const pct = Math.min(100, Math.round((currentMl / targetMl) * 100));

  const startEdit = () => {
    setDraft(currentMl);
    setEditing(true);
    haptic(HAPTIC.tap);
  };

  const commit = () => {
    setEditing(false);
    if (draft !== currentMl) onLogWater(draft);
    haptic(HAPTIC.success);
  };

  const bump = (dir) => {
    haptic(HAPTIC.tap);
    setDraft((d) => Math.max(0, d + dir * 250));
  };

  return (
    <div className="dcard water-wave-card">
      <div className="water-wave-fill" style={{ height: `${pct}%` }}>
        <svg viewBox="0 0 200 20" preserveAspectRatio="none">
          <path d="M0 10 Q 25 0 50 10 T 100 10 T 150 10 T 200 10 V20 H0 Z" fill="rgba(255,255,255,.18)" />
        </svg>
      </div>
      <div className="water-wave-label">
        <div className="stat-pill-icon" style={{ background: 'rgba(74,144,226,.18)', borderColor: 'rgba(74,144,226,.32)' }}>
          💧
        </div>
        {editing ? (
          <div className="edit-stepper" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => bump(-1)}>−</button>
            <input
              type="number"
              value={draft}
              onChange={(e) => setDraft(Number(e.target.value))}
              onKeyDown={(e) => e.key === 'Enter' && commit()}
              autoFocus
            />
            <button onClick={() => bump(1)}>+</button>
            <button className="edit-save" onClick={commit}>
              ✓
            </button>
          </div>
        ) : (
          <div className="editable-stat" onClick={startEdit} title="Click to update">
            <div className="stat-pill-value">{(currentMl / 1000).toFixed(2)}L</div>
            <div className="stat-pill-label">of {(targetMl / 1000).toFixed(1)}L Water</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WaterWaveStat;
