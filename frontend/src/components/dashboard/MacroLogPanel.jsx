// frontend/src/components/dashboard/MacroLogPanel.jsx
// The "+" in the dashboard header expands this in place — logging calories/
// protein/carbs without leaving the page or opening a separate form/page.
import React, { useState } from 'react';
import { haptic, HAPTIC } from '../../hooks/useHaptics';

const MacroLogPanel = ({ open, current, onSave }) => {
  const [draft, setDraft] = useState(current);

  const handleChange = (field) => (e) => {
    setDraft((d) => ({ ...d, [field]: Number(e.target.value) }));
  };

  const handleSave = () => {
    haptic(HAPTIC.success);
    onSave(draft);
  };

  return (
    <div className={`macro-panel${open ? ' open' : ''}`}>
      <div className="macro-panel-inner">
        <div className="macro-field">
          <label>Calories Burned</label>
          <input type="number" value={draft.caloriesBurned} onChange={handleChange('caloriesBurned')} />
        </div>
        <div className="macro-field">
          <label>Protein (g)</label>
          <input type="number" value={draft.proteinG} onChange={handleChange('proteinG')} />
        </div>
        <div className="macro-field">
          <label>Carbs (g)</label>
          <input type="number" value={draft.carbsG} onChange={handleChange('carbsG')} />
        </div>
      </div>
      <button className="btn btn-p" style={{ padding: '9px 20px', fontSize: 11, marginBottom: 14 }} onClick={handleSave}>
        Save Today's Macros
      </button>
    </div>
  );
};

export default MacroLogPanel;
