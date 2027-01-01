// frontend/src/hooks/useChartHover.js
// Shared hover-index state for bar charts / ring segments — components stay
// dumb and just read `activeIndex` to decide scale/opacity/glow.
import { useState, useCallback } from 'react';

export function useChartHover() {
  const [activeIndex, setActiveIndex] = useState(null);
  const onEnter = useCallback((i) => setActiveIndex(i), []);
  const onLeave = useCallback(() => setActiveIndex(null), []);
  return { activeIndex, onEnter, onLeave };
}
