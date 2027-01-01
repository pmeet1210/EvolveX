// frontend/src/components/train/WorkoutPlayer.jsx
// Theater-mode video (true 16:9, wide) with name/meta and a liquid-glass
// control bar sitting in normal document flow BELOW the video — not
// overlaid on top of it. Earlier version absolutely-positioned both the
// name/meta text and the HUD on top of the video guessing at pixel
// offsets, which broke as soon as the HUD's real height didn't match the
// guess (sets/reps text ended up hidden behind the bar). Normal flow can't
// have that class of bug — each block just takes the space it needs.
//
// The glass card itself is split into two layers: a .glass-layer that
// carries backdrop-filter + the liquid SVG distortion, and a .glass-content
// layer on top that holds the actual buttons/text with neither filter
// applied. Putting both filters on the SAME element as the content was
// what made the bar look like flat muddy paint instead of frosted glass —
// backdrop-filter and an SVG feDisplacementMap fight each other when
// stacked on one element. Splitting them lets the background wobble/blur
// while the UI on top stays sharp and legible.

import React, { useEffect, useRef, useState } from 'react';
import MagneticButton from '../common/MagneticButton';
import ProgressRing from './ProgressRing';
import SchedulePanel from './SchedulePanel';
import { haptic, HAPTIC } from '../../hooks/useHaptics';
import { useAdaptiveColor } from '../../hooks/useAdaptiveColor';
import { triggerRipple } from '../../hooks/useRevealAnimations';

const FADE_MS = 180;

const PrevIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M6 5v14M19 5L8 12l11 7V5z" fill="currentColor" />
  </svg>
);
const NextIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M18 5v14M5 5l11 7-11 7V5z" fill="currentColor" />
  </svg>
);
const CheckIcon = ({ justCompleted }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path
      d="M4 12.5l5 5L20 7"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={justCompleted ? 'transport-check-path is-redrawing' : 'transport-check-path'}
    />
  </svg>
);
const InfoIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
    <line x1="12" y1="11" x2="12" y2="16.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="12" cy="7.6" r="1.05" fill="currentColor" />
  </svg>
);
const SwapIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <path
      d="M6 4.5l4 4-4 4M20 8.5H8M18 19.5l-4-4 4-4M4 15.5h12"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const QueueIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const WorkoutPlayer = ({
  exercise,
  exercises,
  dayLabel,
  index,
  total,
  completedCount,
  onPrev,
  onNext,
  onComplete,
  onSelect,
  onSwap,
  canSwap,
  glowRefs,
}) => {
  const [phase, setPhase] = useState('in'); // 'in' | 'out'
  const [shown, setShown] = useState(exercise);
  const [justCompleted, setJustCompleted] = useState(false);
  const [justSwapped, setJustSwapped] = useState(false);
  const [openPanel, setOpenPanel] = useState(null); // 'info' | 'queue' | null
  const advanceTimer = useRef(null);
  const swapTimer = useRef(null);
  const videoRef = useRef(null);
  const hudGlassRef = useRef(null);
  const theaterGlowRef = useRef(null);
  const wrapRef = useRef(null);

  // Cross-fade whenever the exercise identity changes (prev/next/jump/swap).
  useEffect(() => {
    if (!exercise || exercise.slug === shown?.slug) return;
    setOpenPanel(null);
    setPhase('out');
    const t = setTimeout(() => {
      setShown(exercise);
      setPhase('in');
    }, FADE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise?.slug]);

  useEffect(() => () => {
    clearTimeout(advanceTimer.current);
    clearTimeout(swapTimer.current);
  }, []);

  // Close any open popover on an outside click.
  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpenPanel(null);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  // The HUD's glass layer and the ambient glow around/below the theater
  // both tint from the same sampled video color as the full-page wash —
  // targets the glass-layer specifically (not the content layer) so the
  // tint sits behind the blur rather than over crisp text/icons.
  const allGlowRefs = [...(glowRefs || []), hudGlassRef, theaterGlowRef];
  useAdaptiveColor(videoRef, allGlowRefs);

  if (!shown) return null;

  const handleComplete = () => {
    // MagneticButton already fires haptic(HAPTIC.tap) + its own ripple on
    // every click — this success pattern layers a stronger pulse on top
    // for the one action that matters most, same as the original design.
    haptic(HAPTIC.success);
    setJustCompleted(true);
    advanceTimer.current = setTimeout(() => {
      setJustCompleted(false);
      onComplete(shown.slug);
    }, 480);
  };

  const handleSwap = (e) => {
    if (!canSwap) return;
    haptic(HAPTIC.tap);
    triggerRipple(e, e.currentTarget);
    setJustSwapped(true);
    swapTimer.current = setTimeout(() => setJustSwapped(false), 420);
    onSwap();
  };

  const togglePanel = (name, e) => {
    haptic(HAPTIC.tap);
    if (e) triggerRipple(e, e.currentTarget);
    setOpenPanel((cur) => (cur === name ? null : name));
  };

  const isFirst = index === 0;
  const isLast = index === total - 1;
  const cuePreview = shown.formCue
    ? shown.formCue.length > 70 ? `${shown.formCue.slice(0, 70)}...` : shown.formCue
    : 'No cue available for this exercise.';

  return (
    <div className="player-wrap" ref={wrapRef}>
      {/* ===== Theater — video fills the frame; name/meta and the HUD now
          float as overlays anchored to its bottom edge (HUD Theater
          layout), recovering the vertical space normal-flow used to cost
          and making the control bar read as part of the scene instead of
          a separate card stacked underneath it. Both overlays are
          absolutely positioned against THIS element, so their stacking
          order (badge -> name -> hud, z-index 3/3/4) is what keeps them
          from ever colliding — not manual pixel offsets. ===== */}
      <div className="theater">
        <div className="theater-glow" ref={theaterGlowRef} />
        <div className="theater-media" style={{ opacity: phase === 'out' ? 0 : 1 }}>
          <video
            ref={videoRef}
            key={shown.slug}
            className="theater-video"
            muted
            loop
            playsInline
            autoPlay
            poster={shown.posterPath}
          >
            <source src={shown.videoPath} type="video/mp4" />
          </video>
          <div className="theater-tint" />
          <div className="theater-sheen" key={`${shown.slug}-sheen`} />
        </div>
        <div className="theater-badge">TODAY'S SESSION — {dayLabel?.toUpperCase()}</div>

        <div className="player-heading" style={{ opacity: phase === 'out' ? 0 : 1 }}>
          <div key={`${shown.slug}-name`} className="player-name">
            {shown.name.split(' ').map((word, i) => (
              <span key={i} className="player-name-word" style={{ animationDelay: `${i * 55}ms` }}>
                {word}&nbsp;
              </span>
            ))}
          </div>
          <div key={`${shown.slug}-meta`} className="player-meta">
            {shown.sets} sets × {shown.reps}
            <span className="player-meta-dot">·</span>
            {shown.equipment}
          </div>
        </div>

        {/* ===== Liquid glass control bar — floats over the video's bottom
            edge. Two-layer split (.hud-glass-layer for blur/distortion,
            .hud-content for crisp UI) plus a screen-blended caustic layer
            for the drifting water-highlight, and a meniscus inset ring so
            the glass edge itself catches light like a real curved surface. */}
        <div className="hud">
          <div className="glass-mask">
            <div className="glass-fill liquid-distort" ref={hudGlassRef} />
            <div className="glass-caustic-layer" />
          </div>
          <div className="glass-meniscus" />
          <div className="hud-content">
          <div className="hud-top">
            <div className="hud-transport">
              <MagneticButton
                className="t-btn t-side liquid-press"
                onClick={onPrev}
                disabled={isFirst}
                aria-label="Previous exercise"
              >
                <PrevIcon />
              </MagneticButton>

              <MagneticButton
                className={`t-btn t-complete liquid-press${shown.completed ? ' is-done' : ''}${justCompleted ? ' is-popping' : ''}`}
                onClick={handleComplete}
                disabled={shown.completed || justCompleted}
                aria-label="Mark exercise complete"
              >
                <CheckIcon justCompleted={justCompleted} />
              </MagneticButton>

              <MagneticButton
                className="t-btn t-side liquid-press"
                onClick={onNext}
                disabled={isLast}
                aria-label="Next exercise"
              >
                <NextIcon />
              </MagneticButton>

              <div className="hud-ring-wrap">
                <ProgressRing completed={completedCount} total={total} size={32} />
              </div>
            </div>

            <div className="hud-actions">
              <div className="hud-action-wrap">
                <button
                  type="button"
                  className={`action-btn liquid-press${openPanel === 'info' ? ' is-open' : ''}`}
                  onClick={(e) => togglePanel('info', e)}
                  aria-label="Exercise form cue"
                >
                  <InfoIcon /> <span>Cue</span>
                </button>
                <div className={`popover${openPanel === 'info' ? ' is-open' : ''}`}>
                  <div className="glass-mask">
                    <div className="glass-fill liquid-distort" />
                    <div className="glass-caustic-layer" />
                  </div>
                  <div className="glass-meniscus" />
                  <div className="popover-content">
                    <div className="popover-label">FORM CUE</div>
                    <div className="popover-cue">{shown.formCue || 'No cue available for this exercise yet.'}</div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className={`action-btn liquid-press${justSwapped ? ' is-swapping' : ''}`}
                onClick={handleSwap}
                disabled={!canSwap}
                aria-label="Swap for a different exercise"
                title={canSwap ? 'Swap exercise' : 'No alternates available'}
              >
                <SwapIcon /> <span>Swap</span>
              </button>

              <div className="hud-action-wrap">
                <button
                  type="button"
                  className={`action-btn liquid-press${openPanel === 'queue' ? ' is-open' : ''}`}
                  onClick={(e) => togglePanel('queue', e)}
                  aria-label="View full schedule"
                >
                  <QueueIcon /> <span>Queue</span>
                </button>
                <div className={`popover popover-wide${openPanel === 'queue' ? ' is-open' : ''}`}>
                  <div className="glass-mask">
                    <div className="glass-fill liquid-distort" />
                    <div className="glass-caustic-layer" />
                  </div>
                  <div className="glass-meniscus" />
                  <div className="popover-content">
                    <SchedulePanel
                      dayLabel={dayLabel}
                      exercises={exercises}
                      activeIndex={index}
                      onSelect={(i) => { onSelect(i); setOpenPanel(null); }}
                      hideHeader
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <button type="button" className="cue-strip" onClick={(e) => togglePanel('info', e)}>
            <strong>Cue:</strong>&nbsp;{cuePreview}
          </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkoutPlayer;


