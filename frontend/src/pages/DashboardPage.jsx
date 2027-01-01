// frontend/src/pages/DashboardPage.jsx
// Full dashboard — everything is logged in place here, nothing routes to a
// separate form/page. Steps + Water are click-to-edit inline; Calories/
// Protein/Carbs expand from the "+" in the header. Every save calls
// MetricsContext.logProgress, which re-fetches /api/dashboard/overview so
// every widget on the page updates from the same source at once.

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/theme.css';
import { useRevealAnimations, spot } from '../hooks/useRevealAnimations';
import { useMetrics } from '../context/MetricsContext';
import { useAuth } from '../context/AuthContext';
import { useToasts } from '../hooks/useToasts';
import { haptic, HAPTIC } from '../hooks/useHaptics';
import { updateChallenge as apiUpdateChallenge } from '../services/dashboardService';
import ActivityBarChart from '../components/dashboard/ActivityBarChart';
import OverviewRing from '../components/dashboard/OverviewRing';
import StatPillRow from '../components/dashboard/StatPillRow';
import WaterWaveStat from '../components/dashboard/WaterWaveStat';
import ChallengesList from '../components/dashboard/ChallengesList';
import MiniCalendar from '../components/dashboard/MiniCalendar';
import OutputCard from '../components/dashboard/OutputCard';
import ToastHost from '../components/dashboard/ToastHost';
import SkeletonDashboard from '../components/dashboard/SkeletonDashboard';
import MacroLogPanel from '../components/dashboard/MacroLogPanel';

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

const DashboardPage = () => {
  const navigate = useNavigate();
  const { user, metrics, challenges, loading, error, refreshMetrics, logProgress } = useMetrics();
  const { logout } = useAuth();
  const { toasts, push } = useToasts();
  const [macroOpen, setMacroOpen] = useState(false);

  useRevealAnimations([user, metrics]);

  useEffect(() => {
    document.title = user ? `${user.firstName} — Dashboard — EvolveX` : 'Dashboard — EvolveX';
  }, [user]);

  const handleIncrement = async (challenge) => {
    try {
      const newValue = challenge.currentValue + 1;
      const willComplete = newValue >= challenge.targetValue;
      await apiUpdateChallenge(challenge.id, newValue);
      await refreshMetrics();
      if (willComplete) {
        push('Challenge complete!', challenge.title, { icon: '🏁', variant: 'success', duration: 3800 });
      }
    } catch (e) {
      push("Couldn't update", 'Please try again', { icon: '⚠️' });
    }
  };

  const handleLogSteps = async (steps) => {
    try {
      await logProgress({ steps });
      push('Steps updated', `${steps.toLocaleString()} steps logged`, { icon: '👟', duration: 2200 });
    } catch (e) {
      push("Couldn't save", 'Please try again', { icon: '⚠️' });
    }
  };

  const handleLogWater = async (waterMl) => {
    try {
      await logProgress({ waterMl });
      push('Water updated', `${(waterMl / 1000).toFixed(2)}L logged`, { icon: '💧', duration: 2200 });
    } catch (e) {
      push("Couldn't save", 'Please try again', { icon: '⚠️' });
    }
  };

  const handleSaveMacros = async (draft) => {
    try {
      await logProgress(draft);
      setMacroOpen(false);
      push('Macros updated', 'Overview ring refreshed', { icon: '🎽', duration: 2400 });
    } catch (e) {
      push("Couldn't save", 'Please try again', { icon: '⚠️' });
    }
  };

  if (loading) return <SkeletonDashboard />;

  if (error || !metrics || !user) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <p className="sub">Couldn't load your dashboard right now.</p>
        <button className="btn btn-s" onClick={() => navigate('/')}>
          Back Home
        </button>
      </div>
    );
  }

  const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase();
  const hasPhoto = !!user.profilePicture;
  const avatarVideoSrc = getAvatarVideoSrc(user);

  const segments = [
    { value: metrics.today.caloriesBurned, target: metrics.calorieTarget, unit: '' },
    { value: metrics.today.proteinG, target: metrics.proteinTarget, unit: 'g' },
    { value: metrics.today.carbsG, target: metrics.carbTarget, unit: 'g' },
  ];

  return (
    <div className="dash-page" style={{ position: 'relative' }}>
      <div className="dash-bg-grain" />
      <div className="dash-bg-orbs">
        <div className="dash-orb dash-orb-1" />
        <div className="dash-orb dash-orb-2" />
      </div>
      <ToastHost toasts={toasts} />

      <div className="nav-bar" style={{ position: 'relative', zIndex: 2 }}>
        <span className="logo">EvolveX</span>
        <div style={{ display: 'flex', gap: 24 }}>
          <span className="nav-link" onClick={() => navigate('/')}>Home</span>
          <span className="nav-link" onClick={() => navigate('/train')}>Train</span>
          <span className="nav-link">Schedule</span>
          <span className="nav-link" onClick={() => navigate('/menu')}>Nutrition</span>
          <span className="nav-link on">Track</span>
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
                aria-label={`${user?.firstName || 'User'} avatar`}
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

      <div className="dash-header rv-up" style={{ position: 'relative', zIndex: 2, alignItems: 'flex-start' }}>
        <div>
          <div className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            DASHBOARD
            <span className="live-badge">
              <span className="live-dot" /> LIVE
            </span>
          </div>
          <h2 className="h2" style={{ marginBottom: 0 }}>
            {user.firstName}'s Lifestats
          </h2>
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="sub" style={{ fontSize: 12 }}>Log macros</span>
            <button
              className={`macro-toggle${macroOpen ? ' open' : ''}`}
              onClick={() => {
                haptic(HAPTIC.tap);
                setMacroOpen((o) => !o);
              }}
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="dash-grid" style={{ position: 'relative', zIndex: 2, alignItems: 'start' }}>
        <div className="dcard rv-up" style={{ padding: 22 }} onMouseMove={(e) => spot(e, e.currentTarget)}>
          <span className="shine-sweep" />
          <div className="dash-card-title">
            <h3>Activity</h3>
            <span className="tag">Weekly</span>
          </div>
          <ActivityBarChart bars={metrics.weeklyBars} />
        </div>

        <div className="rv-up" style={{ transitionDelay: '100ms', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <StatPillRow
            heartRate={metrics.restingHeartRate}
            steps={metrics.today.steps}
            distanceKm={metrics.today.distanceKm}
            onLogSteps={handleLogSteps}
          />
          <WaterWaveStat currentMl={metrics.today.waterMl} targetMl={metrics.waterTargetMl} onLogWater={handleLogWater} />
        </div>

        <div
          className="dcard rv-up"
          style={{ padding: 22, transitionDelay: '200ms', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
          onMouseMove={(e) => spot(e, e.currentTarget)}
        >
          <span className="shine-sweep" />
          <div className="dash-card-title" style={{ width: '100%' }}>
            <h3>Overview</h3>
            <span className="tag">Today</span>
          </div>
          <OverviewRing segments={segments} />
          <div style={{ width: '100%', marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: '#e0c750' }}>â— Calories Burn</span>
              <span style={{ fontWeight: 700 }}>{metrics.today.caloriesBurned}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'var(--accent)' }}>â— Protein</span>
              <span style={{ fontWeight: 700 }}>{metrics.today.proteinG}g</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ color: 'rgba(255,255,255,.5)' }}>â— Carbs</span>
              <span style={{ fontWeight: 700 }}>{metrics.today.carbsG}g</span>
            </div>
          </div>
          <MacroLogPanel
            open={macroOpen}
            current={{
              caloriesBurned: metrics.today.caloriesBurned,
              proteinG: metrics.today.proteinG,
              carbsG: metrics.today.carbsG,
            }}
            onSave={handleSaveMacros}
          />
        </div>
      </div>

      <div className="dash-grid-lower" style={{ position: 'relative', zIndex: 2 }}>
        <div className="dcard rv-up" style={{ padding: 22 }} onMouseMove={(e) => spot(e, e.currentTarget)}>
          <span className="shine-sweep" />
          <div className="dash-card-title">
            <h3>Challenges</h3>
          </div>
          <ChallengesList challenges={challenges} onIncrement={handleIncrement} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="dcard rv-up" style={{ padding: 22, transitionDelay: '100ms' }} onMouseMove={(e) => spot(e, e.currentTarget)}>
            <span className="shine-sweep" />
            <MiniCalendar />
          </div>
          <div className="dcard rv-up" style={{ padding: 22, transitionDelay: '180ms' }} onMouseMove={(e) => spot(e, e.currentTarget)}>
            <span className="shine-sweep" />
            <div className="dash-card-title">
              <h3>Output</h3>
              <span className="tag">Monthly</span>
            </div>
            <OutputCard weeklyKgDelta={metrics.weeklyKgDelta} goal={user.goal} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
