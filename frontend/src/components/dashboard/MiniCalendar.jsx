// frontend/src/components/dashboard/MiniCalendar.jsx
import React, { useState } from 'react';
import { haptic, HAPTIC } from '../../hooks/useHaptics';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const MiniCalendar = () => {
  const [cursor, setCursor] = useState(new Date());
  const [selected, setSelected] = useState(new Date().toDateString());
  const today = new Date();

  const startOfWeek = new Date(cursor);
  startOfWeek.setDate(cursor.getDate() - cursor.getDay());

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });

  const monthLabel = cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const shiftWeek = (dir) => {
    haptic(HAPTIC.tap);
    const next = new Date(cursor);
    next.setDate(cursor.getDate() + dir * 7);
    setCursor(next);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,.6)' }}>{monthLabel}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={() => shiftWeek(-1)}
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 14, opacity: 0.6 }}
          >
            ‹
          </button>
          <button
            onClick={() => shiftWeek(1)}
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 14, opacity: 0.6 }}
          >
            ›
          </button>
        </div>
      </div>
      <div className="mini-cal-grid">
        {days.map((d, i) => {
          const key = d.toDateString();
          const isToday = key === today.toDateString();
          const isSelected = key === selected;
          return (
            <div key={i}>
              <div style={{ textAlign: 'center', fontSize: 9, color: 'rgba(255,255,255,.4)', marginBottom: 4 }}>
                {DAY_LABELS[d.getDay()]}
              </div>
              <div
                className={`mini-cal-day${isToday ? ' today' : ''}${isSelected && !isToday ? ' selected' : ''}`}
                onClick={() => {
                  haptic(HAPTIC.tap);
                  setSelected(key);
                }}
              >
                {d.getDate()}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MiniCalendar;
