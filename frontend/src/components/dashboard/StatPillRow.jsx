// frontend/src/components/dashboard/StatPillRow.jsx
// Heart rate stays computed/read-only. Steps is click-to-edit — logging it
// also drives the derived distance label and the weekly Activity bars.
import React from 'react';
import { spot } from '../../hooks/useRevealAnimations';
import EditableStat from './EditableStat';

const StatPillRow = ({ heartRate, steps, distanceKm, onLogSteps }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
    <div className="dcard stat-pill" onMouseMove={(e) => spot(e, e.currentTarget)}>
      <div className="stat-pill-icon">
        <span className="pulse-heart" style={{ animationDuration: heartRate ? `${(60 / heartRate).toFixed(2)}s` : '1s' }}>
          ❤️
        </span>
      </div>
      <div>
        <div className="stat-pill-value">{heartRate}bpm</div>
        <div className="stat-pill-label">Resting Heart Rate</div>
      </div>
    </div>

    <div className="dcard stat-pill" onMouseMove={(e) => spot(e, e.currentTarget)}>
      <div className="stat-pill-icon">👟</div>
      <EditableStat
        value={steps}
        displayValue={steps.toLocaleString()}
        subLabel={`Steps · ${distanceKm}km today`}
        step={500}
        onSave={onLogSteps}
      />
    </div>
  </div>
);

export default StatPillRow;
