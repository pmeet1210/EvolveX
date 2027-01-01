// frontend/src/components/common/MagneticButton.jsx
// Reusable magnetic-hover button — used in Hero, PostLoginHomePage, and
// anywhere else a CTA should feel alive. Nudges toward the cursor, springs
// back, and now leaves a ripple at the click point (works everywhere this
// component is already used — Hero, PostLogin/PreLoginHomePage, Dashboard).

import React, { useEffect, useRef, useState } from 'react';
import { haptic, HAPTIC } from '../../hooks/useHaptics';

const MagneticButton = ({ children, className, onClick, strength = 16, style, ...rest }) => {
  const ref = useRef(null);
  const [ripples, setRipples] = useState([]);
  // Cached on enter instead of read on every mousemove — getBoundingClientRect()
  // forces a synchronous layout flush, and the raw mousemove event fires far
  // more often than the screen can repaint, so calling it per-event was the
  // single biggest source of the app-wide stutter: every hover over a HUD
  // button was triggering a forced reflow dozens of times a second.
  const rectRef = useRef(null);
  const rafRef = useRef(null);
  const pendingRef = useRef(null);

  const handleEnter = (e) => {
    const el = ref.current;
    if (!el) return;
    rectRef.current = el.getBoundingClientRect();
    el.style.transition = 'transform .12s cubic-bezier(.4,0,.2,1)';
  };

  const handleMove = (e) => {
    if (!rectRef.current) return;
    pendingRef.current = e;
    if (rafRef.current) return;
    // Batch to one transform write per animation frame (compositor-only,
    // no layout/paint) instead of one per raw mousemove event.
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const ev = pendingRef.current;
      const r = rectRef.current;
      const el = ref.current;
      if (!ev || !r || !el) return;
      const relX = ev.clientX - r.left - r.width / 2;
      const relY = ev.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${relX / strength}px, ${relY / strength}px)`;
    });
  };

  const handleLeave = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    rectRef.current = null;
    const el = ref.current;
    if (el) {
      el.style.transition = 'transform .35s cubic-bezier(.34,1.56,.64,1)';
      el.style.transform = 'translate(0,0)';
    }
  };

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const handleClick = (e) => {
    haptic(HAPTIC.tap);
    const el = ref.current;
    if (el) {
      const r = el.getBoundingClientRect();
      const id = Date.now() + Math.random();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const size = Math.max(r.width, r.height) * 1.6;
      setRipples((prev) => [...prev, { id, x, y, size }]);
      setTimeout(() => setRipples((prev) => prev.filter((rp) => rp.id !== id)), 650);
    }
    if (onClick) onClick(e);
  };

  return (
    <button
      ref={ref}
      className={className}
      onClick={handleClick}
      onMouseEnter={handleEnter}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ transition: 'transform .35s cubic-bezier(.34,1.56,.64,1)', willChange: 'transform', ...style }}
      {...rest}
    >
      {children}
      {ripples.map((rp) => (
        <span
          key={rp.id}
          className="mgn-ripple"
          style={{
            left: rp.x - rp.size / 2,
            top: rp.y - rp.size / 2,
            width: rp.size,
            height: rp.size,
          }}
        />
      ))}
    </button>
  );
};

export default MagneticButton;

