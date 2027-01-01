// frontend/src/hooks/useRevealAnimations.js
// Shared scroll-reveal (.rv-up/.rv-left/.rv-down/.rv-scale) + mcard spotlight
// Used by PreLoginHomePage and PostLoginHomePage

import { useEffect } from 'react';

// Starts watching every reveal element and adds the `in` class when it scrolls
// into view. Exported separately from the hook so it is easy to test.
//
// CHROME vs SAFARI: `.pl-curtain` is hidden with `clip-path: inset(0 0 100% 0)`,
// i.e. clipped to zero height. Chromium's IntersectionObserver measures the
// *clipped* area, so it never reports the curtain as visible and it would stay
// invisible forever (Safari measures the unclipped box, so it worked there).
//
// So curtains are checked by hand instead, using the same rule the observer
// applies to every other reveal element: reveal the moment the element's box
// first touches the viewport. getBoundingClientRect() ignores clip-path, so
// this works identically in every browser. Nothing else changes: same CSS,
// same `in` class, same timing, same transitions.
export function observeReveals() {
  const els = document.querySelectorAll(
    '.rv-up,.rv-left,.rv-down,.rv-scale,.pl-curtain,.pl-card'
  );

  // All the normal reveal elements: unchanged IntersectionObserver behaviour.
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target); // revealed once; no need to keep watching
        }
      });
    },
    { threshold: 0.12 }
  );

  // Clip-path curtains: manual viewport check.
  let curtains = [];
  els.forEach((el) => {
    if (el.classList.contains('pl-curtain')) curtains.push(el);
    else io.observe(el);
  });

  let raf = 0;
  const touchesViewport = (el) => {
    const r = el.getBoundingClientRect();
    return (
      r.bottom >= 0 &&
      r.right >= 0 &&
      r.top <= window.innerHeight &&
      r.left <= window.innerWidth
    );
  };
  const check = () => {
    raf = 0;
    curtains = curtains.filter((el) => {
      if (!touchesViewport(el)) return true; // keep waiting
      el.classList.add('in');
      return false; // revealed
    });
    if (curtains.length === 0) detach();
  };
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(check);
  };
  const detach = () => {
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
  };
  if (curtains.length) {
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    schedule(); // initial check (element may already be on screen)
  }

  return () => {
    io.disconnect();
    detach();
    if (raf) cancelAnimationFrame(raf);
  };
}

export function useRevealAnimations(deps = []) {
  useEffect(() => observeReveals(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps);
}

// Call this on onMouseMove for any .mcard element to get the spotlight effect
export function spot(e, el) {
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - r.left}px`);
  el.style.setProperty('--my', `${e.clientY - r.top}px`);
}

// Subtle 3D tilt following the cursor — same imperative-DOM-write technique
// as spot() above (direct style writes, no state, no re-render), just
// driving a rotateX/rotateY transform instead of a spotlight position.
// Call on mousemove; call resetTilt on mouseleave to ease back to flat.
export function tilt(e, el, maxDeg = 5) {
  const r = el.getBoundingClientRect();
  const px = (e.clientX - r.left) / r.width - 0.5;
  const py = (e.clientY - r.top) / r.height - 0.5;
  el.style.setProperty('--tilt-x', `${(-py * maxDeg).toFixed(2)}deg`);
  el.style.setProperty('--tilt-y', `${(px * maxDeg).toFixed(2)}deg`);
}

export function resetTilt(el) {
  el.style.setProperty('--tilt-x', '0deg');
  el.style.setProperty('--tilt-y', '0deg');
}

// Spawns one .ripple-ring at the tap point, sized to comfortably cover the
// element regardless of where on it you tapped, then removes itself once
// the CSS animation finishes — an expanding outline ring (not a filled
// disc), which is what makes it read as a water ripple rather than a
// Material Design ripple. `el` needs position:relative/absolute for the
// ring's absolute positioning to anchor correctly.
export function triggerRipple(e, el) {
  const r = el.getBoundingClientRect();
  const size = Math.max(r.width, r.height) * 1.6;
  const ring = document.createElement('span');
  ring.className = 'ripple-ring';
  ring.style.width = `${size}px`;
  ring.style.height = `${size}px`;
  ring.style.left = `${e.clientX - r.left}px`;
  ring.style.top = `${e.clientY - r.top}px`;
  el.appendChild(ring);
  ring.addEventListener('animationend', () => ring.remove());
}
