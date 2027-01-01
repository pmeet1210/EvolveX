// frontend/src/hooks/useCountUp.js
// Eased count-up animation. Pass `startWhen` for scroll-triggered stats
// (e.g. combine with an IntersectionObserver) or leave true for on-mount.

import { useEffect, useState } from 'react';

const EASINGS = {
  quint: (t) => 1 - Math.pow(1 - t, 5),
  // Decelerates hardest right at the very end — reads as "settling with
  // real weight" rather than snapping to a stop.
  expo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
};

export function useCountUp(target, startWhen = true, duration = 2200, easing = 'quint') {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!startWhen) return;
    let start = null;
    let raf;
    const ease = EASINGS[easing] || EASINGS.quint;

    function step(ts) {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      setValue(Math.round(target * ease(progress)));
      if (progress < 1) raf = requestAnimationFrame(step);
    }

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [startWhen, target, duration, easing]);

  return value;
}