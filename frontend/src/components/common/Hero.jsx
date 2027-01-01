// frontend/src/components/common/Hero.jsx
// Premium animated hero — same copy/content as before, richer motion layer:
// drifting gradient orbs, cursor spotlight, word-stagger reveal, magnetic
// buttons, eased count-up, film-grain texture, scroll cue.

import React, { useRef, useEffect } from 'react';
import './Hero.css';
import MagneticButton from './MagneticButton';
import { useCountUp } from '../../hooks/useCountUp';

// Splits a line into individually-animated word spans with staggered delay
const StaggeredWords = ({ text, startDelay = 0, step = 90 }) => {
  const words = text.split(' ');
  return (
    <>
      {words.map((w, i) => (
        <span
          key={i}
          className="hero-word"
          style={{ animationDelay: `${startDelay + i * step}ms` }}
        >
          {w}
          {i < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </>
  );
};

const Hero = ({ onPrimaryClick, onSecondaryClick }) => {
  const heroRef = useRef(null);
  const athleteCount = useCountUp(12000, true, 1600);

  // Ambient cursor spotlight — updates CSS vars directly (no re-render)
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const handleMove = (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--sx', `${e.clientX - r.left}px`);
      el.style.setProperty('--sy', `${e.clientY - r.top}px`);
    };
    el.addEventListener('mousemove', handleMove);
    return () => el.removeEventListener('mousemove', handleMove);
  }, []);

  return (
    <div className="hero" ref={heroRef}>
      <div className="hero-grain" />
      <div className="hero-orbs">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>
      <div className="hero-spotlight" />

      <div className="hero-content">
        <div className="hero-badge">
          <span className="hero-badge-ring">
            <span className="pulse-dot" />
          </span>
          PERFORMANCE TRAINING
        </div>

        <h1 className="hero-h1">
          <span className="hero-line">
            <StaggeredWords text="STAY IN" startDelay={220} />
          </span>
          <span className="hero-line">
            <StaggeredWords text="YOUR FOCUS." startDelay={460} />
          </span>
        </h1>
      </div>

      <div className="hero-bottom">
        <div className="mcard hero-cta-card" style={{ animationDelay: '900ms' }}>
          <div>
            <p className="hero-cta-text">
              Every rep tracked. Every set counted.
              <br />
              Engineered for serious results.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <MagneticButton className="btn btn-p" onClick={onPrimaryClick}>
                JOIN NOW
              </MagneticButton>
              <MagneticButton className="btn btn-s" onClick={onSecondaryClick}>
                EXPLORE
              </MagneticButton>
            </div>
          </div>
          <div className="hero-stats">
            <div>
              <div className="hero-stat-num">{Math.round(athleteCount / 1000)}k+</div>
              <div className="hero-stat-label">ATHLETES</div>
            </div>
            <div>
              <div className="hero-stat-num">4.9★</div>
              <div className="hero-stat-label">RATING</div>
            </div>
          </div>
        </div>
      </div>

      <div className="scroll-cue" aria-hidden="true">
        <span />
      </div>
    </div>
  );
};

export default Hero;