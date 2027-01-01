// frontend/src/hooks/useToasts.js
// Small toast queue — push(title, body, opts) shows a slide-in card that
// auto-dismisses. Kept local to whatever page uses it (currently Dashboard).
import { useState, useCallback, useRef } from 'react';

export function useToasts() {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const push = useCallback((title, body, opts = {}) => {
    const id = ++counter.current;
    setToasts((prev) => [...prev, { id, title, body, icon: opts.icon, variant: opts.variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 350);
    }, opts.duration || 3200);
  }, []);

  return { toasts, push };
}
