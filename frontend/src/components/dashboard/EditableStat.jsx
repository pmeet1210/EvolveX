// frontend/src/components/dashboard/EditableStat.jsx
// Click the displayed value to morph it into a stepper + input in place.
// Used for Steps and Water — the two numbers logged directly on the
// dashboard itself, no separate form/page.
import React, { useState } from 'react';
import { haptic, HAPTIC } from '../../hooks/useHaptics';

const EditableStat = ({ value, displayValue, subLabel, step, onSave }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const startEdit = () => {
    setDraft(value);
    setEditing(true);
    haptic(HAPTIC.tap);
  };

  const commit = () => {
    setEditing(false);
    if (draft !== value) onSave(draft);
    haptic(HAPTIC.success);
  };

  const bump = (dir) => {
    haptic(HAPTIC.tap);
    setDraft((d) => Math.max(0, d + dir * step));
  };

  if (editing) {
    return (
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
    );
  }

  return (
    <div className="editable-stat" onClick={startEdit} title="Click to update">
      <div className="stat-pill-value">{displayValue}</div>
      <div className="stat-pill-label">{subLabel}</div>
    </div>
  );
};

export default EditableStat;
