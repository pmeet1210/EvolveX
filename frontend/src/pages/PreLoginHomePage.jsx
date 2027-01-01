// frontend/src/pages/PreLoginHomePage.jsx
// Marketing landing page shown to logged-out visitors.
// Route: "/" when AuthContext.isAuthenticated === false

import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/theme.css';
import './PreLoginHomePage.css';
import { useRevealAnimations, spot } from '../hooks/useRevealAnimations';
import Hero from '../components/common/Hero';
import DashboardPreviewLive from '../components/dashboard/DashboardPreviewLive';

// All static site images now live in frontend/public/images/ — plain path
// strings, no import needed. Drop the real file at the path below.

const testimonials = [
  { quote: "Lost 8kg in 10 weeks following the exact plan it built for me. No guesswork.", name: 'Aditya R.' },
  { quote: 'The nutrition cycling kept meals interesting. Finally stuck with a diet.', name: 'Priya S.' },
  { quote: 'Signed up in 3 minutes, was training that same evening. No fluff.', name: 'Rohan K.' },
  { quote: "First app that actually explained why my macros were set the way they were.", name: 'Neha V.' },
  { quote: 'Went from skipping gym days to a 40-day streak. The dashboard made it addictive.', name: 'Karan M.' },
  { quote: 'Switched from three separate apps to just this one. Genuinely simpler.', name: 'Simran K.' },
];

const features = [
  { icon: '💪', title: 'Personalized Training', desc: 'Weekly plans built from your goal, gender, and activity level.' },
  { icon: '🍽️', title: 'Smart Nutrition', desc: 'Meal suggestions and macros matched to your fat-loss, bulk, or maintain goal.' },
  { icon: '📈', title: 'Progress Tracking', desc: 'Log workouts and measurements, watch your ring fill up week over week.' },
  { icon: '👥', title: 'Community', desc: 'Share progress and swap tips with athletes on the same journey.' },
];

const steps = [
  { title: 'Create your profile', desc: 'Age, body stats, goal, activity level — takes under 3 minutes, no email verification needed.' },
  { title: 'We calibrate everything', desc: 'Training split, calorie targets, and meal suggestions generate instantly from your data.' },
  { title: 'Train, log, evolve', desc: 'Open your dashboard daily, log sessions, and watch your stats move.' },
];

const PreLoginHomePage = () => {
  const navigate = useNavigate();
  useRevealAnimations();

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div>
      {/* NAV */}
      <div className="nav-bar">
        <span className="logo">EvolveX</span>
        <div style={{ display: 'flex', gap: 24 }}>
          <span className="nav-link" onClick={() => scrollTo('s-features')} style={{ cursor: 'pointer' }}>
            Features
          </span>
          <span className="nav-link" onClick={() => scrollTo('s-how')} style={{ cursor: 'pointer' }}>
            How It Works
          </span>
          <span className="nav-link" onClick={() => scrollTo('s-stories')} style={{ cursor: 'pointer' }}>
            Success Stories
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
          <button className="btn btn-p" style={{ padding: '9px 18px', fontSize: 11 }} onClick={() => navigate('/join')}>
            JOIN NOW
          </button>
        </div>
      </div>

      {/* HERO — rich animated version (Hero.jsx). Same copy, richer motion. */}
      <Hero
        onPrimaryClick={() => navigate('/join')}
        onSecondaryClick={() => document.getElementById('s-features')?.scrollIntoView({ behavior: 'smooth' })}
      />

      {/* WHAT YOU GET */}
      <div className="sect sect-glow" id="s-features">
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <div className="rv-up" style={{ textAlign: 'center', maxWidth: 520, margin: '0 auto 50px' }}>
            <div className="eyebrow">WHAT YOU GET</div>
            <h2 className="h2">Four things, one plan</h2>
            <p className="sub" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
              Everything downstream of your profile — nothing generic, nothing copy-pasted.
            </p>
          </div>
          <div className="feature-grid">
            {features.map((f, i) => (
              <div
                key={f.title}
                className="mcard rv-up feature-card"
                style={{ transitionDelay: `${i * 80}ms` }}
                onMouseMove={(e) => spot(e, e.currentTarget)}
              >
                <div className="feature-icon">{f.icon}</div>
                <div className="feature-title">{f.title}</div>
                <div className="feature-desc">{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* HOW IT WORKS */}
      <div className="sect" id="s-how" style={{ background: 'rgba(255,255,255,.018)' }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div className="rv-up" style={{ textAlign: 'center', maxWidth: 480, margin: '0 auto 50px' }}>
            <div className="eyebrow">HOW IT WORKS</div>
            <h2 className="h2">Three minutes to your plan</h2>
          </div>
          <div className="steps-grid">
            {steps.map((s, i) => (
              <div key={s.title} className="rv-up step-item" style={{ transitionDelay: `${i * 120}ms` }}>
                <div className="step-num">{i + 1}</div>
                <div className="step-title">{s.title}</div>
                <div className="step-desc">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* DASHBOARD PREVIEW */}
      <div className="sect">
        <div className="preview-split">
          <div className="rv-left">
            <div className="eyebrow">SEE IT IN ACTION</div>
            <h2 className="h2">
              Your dashboard,
              <br />
              the moment you join
            </h2>
            <p className="sub">
              Real numbers, real schedule, real macros — no placeholder data. This is what opens the second you
              finish your profile.
            </p>
            <button className="btn btn-p" onClick={() => navigate('/join')}>
              Create Your Profile <span className="arw">→</span>
            </button>
          </div>
          <DashboardPreviewLive />
        </div>
      </div>

      {/* TESTIMONIALS */}
      <div className="sect sect-glow testimonial-sect" id="s-stories">
        <div style={{ textAlign: 'center', maxWidth: 480, margin: '0 auto 40px', padding: '0 42px' }}>
          <div className="eyebrow">SUCCESS STORIES</div>
          <h2 className="h2">Real people, real results</h2>
        </div>
        <div className="mq-row">
          {[...testimonials, ...testimonials].map((t, i) => (
            <div className="mcard mq-card" key={i}>
              <div className="stars">★★★★★</div>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,.7)', lineHeight: 1.6, marginBottom: 14 }}>
                {t.quote}
              </p>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,.4)' }}>— {t.name}</div>
            </div>
          ))}
        </div>
      </div>

      {/* FINAL CTA */}
      <div className="sect" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', background: 'rgba(255,255,255,.018)' }}>
        <div className="rv-scale" style={{ maxWidth: 520, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h2 className="h2">Ready to evolve?</h2>
          <p className="sub" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
            Join in under 3 minutes. No email verification, no credit card, just your info and your goal.
          </p>
          <button className="btn btn-p" style={{ fontSize: 13, padding: '16px 34px' }} onClick={() => navigate('/join')}>
            START YOUR JOURNEY <span className="arw">→</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default PreLoginHomePage;

