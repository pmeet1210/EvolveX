// frontend/src/hooks/useAdaptiveColor.js
// Samples the average color of a playing <video> onto a tiny (16×16)
// offscreen canvas at a throttled interval, then writes the result
// directly as backgroundColor onto one or more target refs — bypassing
// React state entirely so sampling never triggers a re-render. The visual
// smoothing (color A gently blending to color B) comes from a plain CSS
// `transition: background-color` on the target elements, not from any
// interpolation logic here.
//
// Videos in this app are same-origin (frontend/public/videos/), so canvas
// pixel readback is safe — no CORS taint, no crossOrigin attribute needed.

import { useEffect, useRef } from 'react';

const SAMPLE_SIZE = 16;

export function useAdaptiveColor(videoRef, targetRefs, { interval = 700 } = {}) {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const rafRef = useRef(null);
  const lastSampleRef = useRef(0);

  useEffect(() => {
    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
      canvasRef.current.width = SAMPLE_SIZE;
      canvasRef.current.height = SAMPLE_SIZE;
      ctxRef.current = canvasRef.current.getContext('2d', { willReadFrequently: true });
    }
    const ctx = ctxRef.current;

    const sample = (ts) => {
      rafRef.current = requestAnimationFrame(sample);
      if (ts - lastSampleRef.current < interval) return;
      lastSampleRef.current = ts;

      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0) return;

      try {
        ctx.drawImage(video, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        const { data } = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        let r = 0, g = 0, b = 0;
        const pixelCount = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
        r = Math.round(r / pixelCount);
        g = Math.round(g / pixelCount);
        b = Math.round(b / pixelCount);

        const rgb = `rgb(${r}, ${g}, ${b})`;
        targetRefs.forEach((ref) => {
          if (ref.current) ref.current.style.backgroundColor = rgb;
        });
      } catch (e) {
        // Video not ready this tick, or a rare decode edge case — skip
        // silently, the next scheduled sample will just try again.
      }
    };

    rafRef.current = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoRef, interval]);
}

