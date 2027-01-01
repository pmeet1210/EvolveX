// frontend/src/components/dashboard/ToastHost.jsx
// Slide-in notification stack. Parent owns the toasts array + push/remove —
// this component only renders it. Auto-dismiss is handled by the pusher.
import React from 'react';

const ToastHost = ({ toasts }) => (
  <div className="toast-host">
    {toasts.map((t) => (
      <div key={t.id} className={`toast ${t.variant || ''} ${t.leaving ? 'leaving' : ''}`}>
        <span className="toast-icon">{t.icon || '✓'}</span>
        <div>
          <div style={{ fontWeight: 700 }}>{t.title}</div>
          {t.body && <div style={{ color: 'rgba(255,255,255,.6)', fontSize: 11, marginTop: 2 }}>{t.body}</div>}
        </div>
      </div>
    ))}
  </div>
);

export default ToastHost;
