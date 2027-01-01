// frontend/src/components/common/LiquidGlassDefs.jsx
// Renders once at the app root (see App.jsx). Contains the SVG filter that
// gives "liquid glass" surfaces their subtle watery distortion — a very
// low-amplitude feTurbulence/feDisplacementMap pair, animated slowly via
// SMIL so the surface never looks static, the way light moving across a
// curved glass/water surface never quite settles.
//
// Deliberately kept invisible (width/height 0, aria-hidden) — this
// component renders nothing on its own, it only registers the filter for
// any element elsewhere in the app that references filter:url(#liquidGlass).
// Kept subtle-but-felt on purpose: too strong reads as a screen-warping
// bug, not premium. Now that this filter only ever applies to isolated
// background glass-layers (never the same element as button/text content
// — see WorkoutPlayer.jsx's split-layer pattern), the amplitude can push
// a bit further than a first pass would allow, since there's no legibility
// risk to weigh against.

// frontend/src/components/common/LiquidGlassDefs.jsx
// Renders once at the app root (see App.jsx). Registers the single SVG
// filter used for the "liquid glass" watery distortion.
//
// PERFORMANCE NOTE — this used to also animate the filter's own inputs via
// SMIL <animate> (baseFrequency) and layer in a second feDiffuseLighting
// filter for the caustic highlight. Both are individually expensive, but
// the real problem was combining them: an animated filter INPUT forces the
// browser to regenerate the entire noise texture and re-run the filter
// graph from scratch on every single frame — it can never cache/reuse the
// previous result the way it can with a plain CSS transform. That's what
// was making every glass surface (and everything near it, since paint
// work competes for the same frame budget) feel like it was dropping
// frames. feDiffuseLighting compounded it further — it's one of the most
// expensive SVG filter primitives to evaluate per-pixel.
//
// Fix: the turbulence here is now STATIC (no <animate>), so the browser
// computes the noise field once and can reuse that cached raster every
// frame — moving or fading the element that uses it is then a cheap,
// GPU-only compositor operation (see .glass-fill's CSS animation in
// theme.css), not a filter re-evaluation. The caustic "moving light"
// effect no longer uses a filter at all — it's a plain animated CSS
// gradient now (theme.css's .glass-caustic-layer), the same lightweight
// technique already used elsewhere in this app (.dcard::before), which
// costs the compositor almost nothing.
import React from 'react';

const LiquidGlassDefs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <defs>
      <filter id="liquidGlass" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.008 0.014" numOctaves="2" seed="7" result="noise" />
        <feGaussianBlur in="noise" stdDeviation="1.2" result="smoothNoise" />
        <feDisplacementMap in="SourceGraphic" in2="smoothNoise" scale="11" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

export default LiquidGlassDefs;


