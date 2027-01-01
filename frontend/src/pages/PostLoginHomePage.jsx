// frontend/src/pages/PostLoginHomePage.jsx
// Personalized dashboard shown to logged-in users. Rebuilt with:
// - Numbered section labels ("01 — YOUR PROFILE") instead of plain eyebrows
// - Ambient video bleeding into Training (left) and Nutrition (right) sections
// - Track stays clean/data-only — a number needs to read instantly, no motion competing with it
// - A live clock near the greeting — small detail that makes the page feel alive, not static
// - Slower, more confident reveal timing (curtain + weighted card settle)

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/theme.css';
import './PostLoginHomePage.css';
import { useRevealAnimations, spot } from '../hooks/useRevealAnimations';
import { useCountUp } from '../hooks/useCountUp';
import MagneticButton from '../components/common/MagneticButton';
import AmbientVideo from '../components/common/AmbientVideo';
import { getCurrentUser } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { useMetrics } from '../context/MetricsContext';

const goalLabels = {
  lose_fat: 'Lose Fat',
  build_muscle: 'Build Muscle',
  maintain: 'Maintain Weight',
};

function getAvatarGender(user) {
  let cachedGender = '';
  try {
    const raw = localStorage.getItem('user');
    if (raw) cachedGender = JSON.parse(raw)?.gender || '';
  } catch {
    cachedGender = '';
  }

  const rawGender = user?.gender || cachedGender;
  const gender = String(rawGender || '').trim().toLowerCase();
  return gender === 'male' || gender === 'female' ? gender : '';
}

function getAvatarVideoSrc(user) {
  const gender = getAvatarGender(user);
  if (gender === 'male') return '/avatars/male_video.mp4';
  if (gender === 'female') return '/avatars/female_video.mp4';
  return '';
}

function estimateCalories(user) {
  if (!user) return 0;
  const bmr = 10 * user.weight + 6.25 * user.height - 5 * user.age + (user.gender === 'male' ? 5 : -161);
  const activityMult = { beginner: 1.3, intermediate: 1.5, advanced: 1.7 }[user.activityLevel] || 1.4;
  const goalMult = { lose_fat: 0.85, build_muscle: 1.12, maintain: 1.0 }[user.goal] || 1.0;
  return Math.round(bmr * activityMult * goalMult);
}

// Small live-feeling detail — a ticking local clock, daoism.systems-style.
// Kept in its own tiny component so the once-per-second tick re-renders only
// this text, not the whole page (and every video/animation inside it).
function LiveClockText() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);
  const hh = String(time.getHours()).padStart(2, '0');
  const mm = String(time.getMinutes()).padStart(2, '0');
  const ss = String(time.getSeconds()).padStart(2, '0');
  return <>{`${hh}:${mm}:${ss}`}</>;
}

const PostLoginHomePage = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { metrics: dashMetrics } = useMetrics(); // slim glimpse data for 03 — PROGRESS

  useRevealAnimations([user]);

  useEffect(() => {
    getCurrentUser()
      .then((data) => setUser(data.user))
      .catch((err) => {
        console.error('Failed to load user (likely a stale/invalid token):', err);
        // Clear the bad token so we don't loop back here on every render —
        // without this, isAuthenticated stays true and RootRoute keeps
        // sending us right back to this same failing fetch.
        logout();
        navigate('/');
      })
      .finally(() => setLoading(false));
  }, [navigate, logout]);

  useEffect(() => {
    if (!user || !dashMetrics) return;
    const ring = document.getElementById('trackRing');
    const section = document.getElementById('s-track');
    if (!ring || !section) return;

    const weeklyProgress = dashMetrics.overallPercent / 100;
    const circumference = 327;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setTimeout(() => {
              ring.style.transition = 'stroke-dashoffset 1.8s cubic-bezier(.16,1,.3,1)';
              ring.style.strokeDashoffset = circumference * (1 - weeklyProgress);
            }, 250);
            io.disconnect();
          }
        });
      },
      { threshold: 0.3 }
    );
    io.observe(section);
    return () => io.disconnect();
  }, [user, dashMetrics]);

  // Hooks run unconditionally every render — safe fallbacks before user loads
  const calories = user ? estimateCalories(user) : 0;
  const animatedCalories = useCountUp(calories, !!user, 2600, 'expo');
  const animatedBmiTenths = useCountUp(user ? Math.round(user.bmi * 10) : 0, !!user, 2200, 'expo');
  const animatedStreak = useCountUp(user?.streak ?? 0, !!user, 1800, 'expo');

  if (loading) {
    return (
      <div className="dashboard-loading">
        <span className="pulse-dot" /> Loading your dashboard...
      </div>
    );
  }

  if (!user) return null;

  const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase();
  const hasPhoto = !!user.profilePicture;
  const avatarVideoSrc = getAvatarVideoSrc(user);

  return (
    <div>
      {/* NAV */}
      <div className="nav-bar">
        <span className="logo">EvolveX</span>
        <div style={{ display: 'flex', gap: 24 }}>
          <span className="nav-link on">Home</span>

          <span
            className="nav-link"
            onClick={() => navigate('/train')}
          >
            Train
          </span>

          <span
            className="nav-link"
            onClick={() => navigate('/schedule')}
          >
            Schedule
          </span>

          <span className="nav-link" onClick={() => navigate('/menu')}>
            Nutrition
          </span>

          <span
            className="nav-link"
            onClick={() => navigate('/dashboard')}
          >
            Track
          </span>

          <span
            className="nav-link"
            onClick={() => navigate('/profile')}
          >
            Profile
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <span
            className="nav-link"
            onClick={() => { logout(); navigate('/'); }}
            title="Log out"
          >
            Log Out
          </span>
          <div
            className="avatar"
            style={{
              width: 34,
              height: 34,
              fontSize: 12,
              overflow: 'hidden',
              padding: 0,
            }}
          >
            {hasPhoto ? (
              <img
                src={`http://localhost:5001${user.profilePicture}`}
                alt={user.firstName}
                style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block' }}
              />
            ) : avatarVideoSrc ? (
              <video
                src={avatarVideoSrc}
                aria-label={`${user.firstName} avatar`}
                autoPlay
                loop
                muted
                playsInline
                style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              initials
            )}
          </div>
        </div>
      </div>

      {/* GREETING — profile photo takes the lead, live clock as the "alive" detail */}
      <div className="sect greeting-sect" style={{ position: 'relative', overflow: 'hidden' }}>
        <div className="fx-grain" />
        <div className="fx-orbs">
          <div className="fx-orb fx-orb-a" />
          <div className="fx-orb fx-orb-b" />
        </div>

        <div className="greeting-row" style={{ position: 'relative', zIndex: 3 }}>
          <div className="greeting-left rv-scale in">
            <div className="greeting-photo-wrap">
              {hasPhoto ? (
                <img
                  className="greeting-photo"
                  src={`http://localhost:5001${user.profilePicture}`}
                  alt={user.firstName}
                />
              ) : avatarVideoSrc ? (
                <video
                  className="greeting-photo greeting-photo-fallback"
                  src={avatarVideoSrc}
                  aria-label={`${user.firstName} avatar`}
                  autoPlay
                  loop
                  muted
                  playsInline
                  style={{ objectFit: 'cover' }}
                />
              ) : (
                <div className="greeting-photo greeting-photo-fallback">{initials}</div>
              )}
            </div>

            <div>
              <div className="live-clock">
                <span className="live-dot" />
                LIVE — <LiveClockText />
              </div>
              <h1 className="greeting-h1">
                {`Hey ${user.firstName},`.split(' ').map((w, i) => (
                  <span key={i} className="greet-word" style={{ animationDelay: `${i * 90}ms` }}>
                    {w}&nbsp;
                  </span>
                ))}
                <br />
                {`ready to train?`.split(' ').map((w, i) => (
                  <span key={i} className="greet-word" style={{ animationDelay: `${300 + i * 90}ms` }}>
                    {w}&nbsp;
                  </span>
                ))}
              </h1>
              <p className="greeting-sub">
                {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })} — on
                your {goalLabels[user.goal] || user.goal} program
              </p>
            </div>
          </div>

          <div className="rv-up in mcard today-card" onMouseMove={(e) => spot(e, e.currentTarget)}>
            <span className="pulse-dot" />
            <div>
              <div className="today-label">TODAY'S FOCUS</div>
              <div className="today-value">Push Day — 50 min</div>
            </div>
            <MagneticButton className="btn btn-p" style={{ padding: '9px 16px', fontSize: 10, marginLeft: 10 }}>
              START
            </MagneticButton>
          </div>
        </div>
      </div>

      {/* 01 — YOUR PROFILE */}
      <div id="s-profile" className="sect sect-glow" style={{ scrollMarginTop: 64 }}>
        <div className="profile-split">
          <div className="pl-curtain">
            <div className="section-number">01 — YOUR PROFILE</div>
            <h2 className="h2">
              Everything calibrated
              <br />
              to you
            </h2>
            <p className="sub">Pulled directly from your account — update anytime and every plan belowrecalculates.</p>
            <MagneticButton className="btn btn-s" onClick={() => navigate('/profile')}>
              Edit Profile <span className="arw">→</span>
            </MagneticButton>
          </div>

          <div className="mcard pl-card profile-card" onMouseMove={(e) => spot(e, e.currentTarget)}>
            <div className="field-grid">
              <div className="field-box">
                <div className="field-label">AGE</div>
                <div className="field-value">{user.age}</div>
              </div>
              <div className="field-box">
                <div className="field-label">GENDER</div>
                <div className="field-value" style={{ textTransform: 'capitalize' }}>
                  {user.gender}
                </div>
              </div>
            </div>
            <div className="field-grid">
              <div className="field-box">
                <div className="field-label">HEIGHT (CM)</div>
                <div className="field-value">{user.height?.toFixed(1)}</div>
              </div>
              <div className="field-box">
                <div className="field-label">WEIGHT (KG)</div>
                <div className="field-value">{user.weight?.toFixed(1)}</div>
              </div>
            </div>
            <div className="field-grid" style={{ marginBottom: 18 }}>
              <div className="field-box">
                <div className="field-label">FITNESS GOAL</div>
                <div className="field-value">{goalLabels[user.goal] || user.goal}</div>
              </div>
              <div className="field-box">
                <div className="field-label">ACTIVITY LEVEL</div>
                <div className="field-value" style={{ textTransform: 'capitalize' }}>
                  {user.activityLevel}
                </div>
              </div>
            </div>
            <div className="profile-footer">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="pulse-dot" />
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,.5)' }}>Calculated daily</span>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 16 }}>
                <div style={{ textAlign: 'right' }}>
                  <div className="stat-accent">{animatedCalories}</div>
                  <div className="stat-unit">KCAL</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="stat-accent">{(animatedBmiTenths / 10).toFixed(1)}</div>
                  <div className="stat-unit">BMI</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 02 — TRAINING — ambient video bleeds in on the LEFT, content sits RIGHT */}
      <div
        id="s-train"
        className="sect video-section"
        style={{ scrollMarginTop: 64, background: 'rgba(255,255,255,.018)' }}
      >
        <AmbientVideo src="/videos/training-showcase.mp4" poster="/images/workouts/training-poster.jpg" side="left" />

        <div className="video-section-grid">
          <div className="video-spacer" aria-hidden="true" />

          <div className="pl-curtain video-content">
            <div className="section-number">02 — TRAINING</div>
            <h2 className="h2">
              Today's session
              <br />
              is loaded
            </h2>
            <p className="sub">Live stats from your last 14 days of logged workouts.</p>
            <MagneticButton className="btn btn-p" onClick={() => navigate('/train')}>
              Open Today's Workout <span className="arw">→</span>
            </MagneticButton>

            <div className="train-grid">
              <div className="mcard pl-card train-card" onMouseMove={(e) => spot(e, e.currentTarget)}>
                <div className="train-label">TODAY</div>
                <div className="train-value">Push Day</div>
                <div className="train-sub">5 exercises · 50 min</div>
              </div>
              <div
                className="mcard pl-card train-card"
                style={{ transitionDelay: '120ms' }}
                onMouseMove={(e) => spot(e, e.currentTarget)}
              >
                <div className="train-label">YOUR STREAK</div>
                <div className="train-big">{animatedStreak}🔥</div>
                <div className="train-sub">days</div>
              </div>
              <div
                className="mcard pl-card train-card"
                style={{ transitionDelay: '240ms' }}
                onMouseMove={(e) => spot(e, e.currentTarget)}
              >
                <div className="train-label">NEXT PR</div>
                <div className="train-value" style={{ marginBottom: 6 }}>
                  Bench 70kg
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: '74%' }} />
                </div>
              </div>
              <div
                className="mcard pl-card train-card"
                style={{ transitionDelay: '360ms' }}
                onMouseMove={(e) => spot(e, e.currentTarget)}
              >
                <div className="train-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span className="pulse-dot" />
                  LAST SESSION
                </div>
                <div className="train-value">Leg Day</div>
                <div className="train-sub">2 days ago</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 03 — PROGRESS — deliberately clean, no video. This number needs to
          read instantly and be trusted; motion competing with it works against that. */}
      <div id="s-track" className="sect" style={{ scrollMarginTop: 64 }}>
        <div className="profile-split">
          <div className="pl-curtain">
            <div className="section-number">03 — PROGRESS</div>
            <h2 className="h2">
              You're {dashMetrics ? dashMetrics.overallPercent : '--'}% to
              <br />
              today's target
            </h2>
            <p className="sub">Based on steps, water intake, and calories burned today. Full breakdown on your dashboard.</p>
            <MagneticButton className="btn btn-s" onClick={() => navigate('/dashboard')}>
              View Full Dashboard <span className="arw">→</span>
            </MagneticButton>
          </div>
          <div className="mcard pl-card ring-card" onMouseMove={(e) => spot(e, e.currentTarget)}>
            <svg width="180" height="180" viewBox="0 0 180 180">
              <circle cx="90" cy="90" r="52" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="14" />
              <circle
                id="trackRing"
                cx="90"
                cy="90"
                r="52"
                fill="none"
                stroke="#8de0a8"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray="327"
                strokeDashoffset="327"
                transform="rotate(-90 90 90)"
              />
              <text x="90" y="84" textAnchor="middle" fill="#fff" fontFamily="Bricolage Grotesque" fontSize="28" fontWeight="800">
                {dashMetrics ? dashMetrics.overallPercent : 0}%
              </text>
              <text x="90" y="104" textAnchor="middle" fill="rgba(255,255,255,.5)" fontSize="10">
                TODAY
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* 04 — NUTRITION — ambient video bleeds in on the RIGHT, content sits LEFT */}
      <div className="sect video-section" style={{ background: 'rgba(255,255,255,.018)' }}>
        <AmbientVideo src="/videos/nutrition-showcase.mp4" poster="/images/nutrition/nutrition-poster.jpg" side="right" />

        <div className="video-section-grid">
          <div className="pl-curtain video-content">
            <div className="section-number">04 — NUTRITION</div>
            <h2 className="h2">
              Today's meals, matched
              <br />
              to {goalLabels[user.goal] || user.goal}
            </h2>
            <p className="sub">Suggestions refresh daily based on your logged intake.</p>

            <div className="meal-list">
              <div className="mcard pl-card meal-row" onMouseMove={(e) => spot(e, e.currentTarget)}>
                <div className="meal-label">BREAKFAST</div>
                <div className="meal-name">Vegetable Upma</div>
                <div className="meal-desc">Balanced carbs and fiber to start the day steady.</div>
              </div>
              <div
                className="mcard pl-card meal-row"
                style={{ transitionDelay: '120ms' }}
                onMouseMove={(e) => spot(e, e.currentTarget)}
              >
                <div className="meal-label">LUNCH</div>
                <div className="meal-name">Dal, Rice & Sabzi</div>
                <div className="meal-desc">Classic balance — protein, carbs, micronutrients.</div>
              </div>
              <div
                className="mcard pl-card meal-row"
                style={{ transitionDelay: '240ms' }}
                onMouseMove={(e) => spot(e, e.currentTarget)}
              >
                <div className="meal-label">SNACK</div>
                <div className="meal-name">Mixed Fruit Bowl</div>
                <div className="meal-desc">Natural sugars, vitamins, easy digestion.</div>
              </div>
            </div>
          </div>

          <div className="video-spacer" aria-hidden="true" />
        </div>
      </div>

      {/* QUICK ACTION FOOTER — unnumbered, this is a CTA, not a content section */}
      <div className="sect sect-glow" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <div className="pl-curtain" style={{ maxWidth: 520, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h2 className="h2">Keep the streak alive</h2>
          <p className="sub" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
            You're {animatedStreak} days in. One more session today keeps it going.
          </p>
          <MagneticButton
            className="btn btn-p"
            style={{ fontSize: 13, padding: '16px 34px' }}
            onClick={() => navigate('/train')}
          >
            LOG TODAY'S WORKOUT <span className="arw">→</span>
          </MagneticButton>
        </div>
      </div>
    </div>
  );
};

export default PostLoginHomePage;
