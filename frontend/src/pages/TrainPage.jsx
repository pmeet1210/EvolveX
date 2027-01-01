// frontend/src/pages/TrainPage.jsx
// Orchestrates today's workout session. State machine:
//   player -> resting (only if the completed exercise has restRequired) -> player
//   player -> session complete (once every exercise is done)
//   rest day (exercises.length === 0) shows RestDayPopup instead of the player
// The plan itself is never edited client-side — every completion toggle
// round-trips through /api/workouts/complete/:slug so a refresh or a second
// device always shows the true state.

import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import '../styles/theme.css';
import './TrainPage.css';
import { useAuth } from '../context/AuthContext';
import { useMetrics } from '../context/MetricsContext';
import { useRevealAnimations } from '../hooks/useRevealAnimations';
import { getTodayWorkout, getDayWorkout, getExerciseLibrary, toggleExerciseComplete } from '../services/workoutService';
import WorkoutPlayer from '../components/train/WorkoutPlayer';
import RestTimer from '../components/train/RestTimer';
import RestDayPopup from '../components/train/RestDayPopup';
import ConfettiBurst from '../components/dashboard/ConfettiBurst';

// Mirrors the backend's shapeExercise() in utils/calculations.js — needed
// client-side because Swap never round-trips to the server (it's session-
// only, see decision log), so the frontend has to shape a raw library row
// into the same display format the player expects.
function shapeSwappedExercise(ex, workout) {
  const isDuration = ex.trackingType === 'duration';
  const isCardio = ex.category === 'cardio';
  let sets = workout.sets;
  let reps = workout.reps;
  if (isCardio) {
    sets = 1;
    reps = `${Math.round((ex.defaultDurationSec || 600) / 60)} min`;
  } else if (isDuration) {
    reps = `${ex.defaultDurationSec || 45}s`;
  }
  return {
    slug: ex.slug,
    name: ex.name,
    category: ex.category,
    equipment: ex.equipment,
    trackingType: ex.trackingType,
    formCue: ex.formCue || null,
    sets,
    reps,
    restRequired: !!ex.restRequired,
    restSeconds: ex.restSeconds || 0,
    videoPath: `/videos/exercises/${ex.slug}.mp4`,
    posterPath: `/images/exercises/${ex.slug}.jpg`,
    completed: false,
  };
}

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

const TrainPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Present only when Train was opened from a Schedule day-pick
  // (/train?date=2026-08-21) — everything else about the page is
  // identical either way, right down to which endpoint it calls.
  const selectedDate = searchParams.get('date');
  const { logout } = useAuth();
  const { user } = useMetrics();

  const [workout, setWorkout] = useState(null);
  const [library, setLibrary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [resting, setResting] = useState(null); // { restSeconds, nextName } | null
  const [showRestDay, setShowRestDay] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  // Full-viewport adaptive wash — one fixed layer behind the entire page
  // (nav bar included), color driven live from the current exercise's
  // video via useAdaptiveColor, imperatively — see WorkoutPlayer.jsx. A
  // static CSS vignette sits above it so color reads as ambient mood
  // rather than a flat flood or a boxed-in glow around one element.
  const adaptiveBgRef = useRef(null);
  const glowRefs = [adaptiveBgRef];

  useRevealAnimations([workout]);

  useEffect(() => {
    document.title = 'Train — EvolveX';
    loadWorkout();
    loadLibrary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const loadLibrary = async () => {
    try {
      const data = await getExerciseLibrary();
      setLibrary(data.exercises || []);
    } catch (e) {
      // Non-fatal — Swap just won't have alternatives to offer if this
      // fails; the core session still works without it.
    }
  };

  const loadWorkout = async () => {
    try {
      setLoading(true);
      const data = selectedDate ? await getDayWorkout(selectedDate) : await getTodayWorkout();
      setWorkout(data);
      setError(null);
      if (data.exercises.length === 0) {
        setShowRestDay(true);
      } else {
        const firstIncomplete = data.exercises.findIndex((e) => !e.completed);
        setCurrentIndex(firstIncomplete === -1 ? 0 : firstIncomplete);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="train-loading">
        <span className="pulse-dot" />
        <span>Loading today's session...</span>
      </div>
    );
  }

  if (error || !workout) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <p className="sub">Couldn't load today's workout.</p>
        <button className="btn btn-s" onClick={() => navigate('/')}>Back Home</button>
      </div>
    );
  }

  const { exercises, dayLabel, progress } = workout;
  const isSessionComplete = progress.total > 0 && progress.completed === progress.total;
  const activeExercise = exercises[currentIndex];

  // Same-category alternates for Swap, excluding whatever's already
  // occupying a slot in today's list (no duplicate exercises in one
  // session). Plain filter, not memoized — this is a scan over at most 37
  // rows and recomputing it every render is cheap; memoizing it would also
  // mean calling a hook after the early returns above, which breaks the
  // Rules of Hooks.
  const usedSlugs = new Set(exercises.map((e) => e.slug));
  const swapAlternates = activeExercise
    ? library.filter((ex) => ex.category === activeExercise.category && !usedSlugs.has(ex.slug))
    : [];

  const handleSwap = () => {
    if (swapAlternates.length === 0 || !workout) return;
    const shaped = shapeSwappedExercise(swapAlternates[0], workout);
    setWorkout((w) => {
      const updatedExercises = w.exercises.map((e, i) => (i === currentIndex ? shaped : e));
      const newCompletedCount = updatedExercises.filter((e) => e.completed).length;
      return {
        ...w,
        exercises: updatedExercises,
        progress: { completed: newCompletedCount, total: updatedExercises.length },
      };
    });
  };

  const handlePrev = () => {
    setResting(null);
    setCurrentIndex((i) => Math.max(0, i - 1));
  };

  const handleNext = () => {
    setResting(null);
    setCurrentIndex((i) => Math.min(exercises.length - 1, i + 1));
  };

  const handleSelectFromSchedule = (i) => {
    setResting(null);
    setCurrentIndex(i);
  };

  const advanceAfterComplete = (completedIdx) => {
    const nextIncomplete = exercises.findIndex((e, i) => i > completedIdx && !e.completed);
    if (nextIncomplete !== -1) {
      setCurrentIndex(nextIncomplete);
    } else if (completedIdx < exercises.length - 1) {
      setCurrentIndex(completedIdx + 1);
    }
  };

  const handleComplete = async (slug) => {
    const idx = exercises.findIndex((e) => e.slug === slug);
    if (idx === -1) return;
    const ex = exercises[idx];

    try {
      await toggleExerciseComplete(slug, selectedDate);
    } catch (e) {
      // Non-fatal — keep the local UI responsive even if the network call
      // failed; a future reload will reconcile with the server's truth.
    }

    const updatedExercises = exercises.map((e, i) => (i === idx ? { ...e, completed: true } : e));
    const newCompletedCount = updatedExercises.filter((e) => e.completed).length;
    const newProgress = { completed: newCompletedCount, total: updatedExercises.length };

    setWorkout((w) => ({ ...w, exercises: updatedExercises, progress: newProgress }));

    const willBeSessionComplete = newProgress.completed === newProgress.total;
    if (willBeSessionComplete) {
      setShowConfetti(true);
      return;
    }

    if (ex.restRequired) {
      const nextIdx = idx < updatedExercises.length - 1 ? idx + 1 : idx;
      setResting({ restSeconds: ex.restSeconds, nextName: updatedExercises[nextIdx]?.name || '' });
    } else {
      advanceAfterComplete(idx);
    }
  };

  const handleRestDone = () => {
    setResting(null);
    setCurrentIndex((i) => Math.min(exercises.length - 1, i + 1));
  };

  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase();
  const hasPhoto = !!user?.profilePicture;
  const avatarVideoSrc = getAvatarVideoSrc(user);

  return (
    <div className="train-page">
      <div className="adaptive-bg-fill" ref={adaptiveBgRef} />
      <div className="adaptive-bg-vignette" />
      <div className="dash-bg-grain" />

      <div className="nav-bar" style={{ position: 'relative', zIndex: 2 }}>
        <span className="logo">EvolveX</span>
        <div style={{ display: 'flex', gap: 24 }}>
          <span className="nav-link" onClick={() => navigate('/')}>Home</span>
          <span className="nav-link on">Train</span>
          <span className="nav-link" onClick={() => navigate('/schedule')}>Schedule</span>
          <span className="nav-link" onClick={() => navigate('/menu')}>Nutrition</span>
          <span className="nav-link" onClick={() => navigate('/dashboard')}>Track</span>
          <span
            className="nav-link"
            onClick={() => navigate('/profile')}
          >
            Profile
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <span className="nav-link" onClick={() => { logout(); navigate('/'); }} title="Log out">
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

      <div className="train-body rv-up">
        <div className="train-layout">
          {isSessionComplete ? (
            <div className="tglass train-complete-card">
              <div className="glass-mask">
                <div className="glass-fill liquid-distort" />
                <div className="glass-caustic-layer" />
              </div>
              <div className="glass-meniscus" />
              <div className="tglass-content" style={{ position: 'relative' }}>
                {showConfetti && <ConfettiBurst onDone={() => setShowConfetti(false)} />}
                <div className="train-complete-icon">✓</div>
                <div className="train-complete-title">Session complete</div>
                <p className="sub" style={{ margin: '0 auto 22px' }}>
                  Every exercise logged for {dayLabel.toLowerCase()}. Nice work.
                </p>
                <button className="btn btn-p" onClick={() => navigate('/')}>Back Home</button>
              </div>
            </div>
          ) : resting ? (
            <RestTimer
              seconds={resting.restSeconds}
              nextExerciseName={resting.nextName}
              onDone={handleRestDone}
              onSkip={handleRestDone}
            />
          ) : (
            <WorkoutPlayer
              exercise={activeExercise}
              exercises={exercises}
              dayLabel={dayLabel}
              index={currentIndex}
              total={exercises.length}
              completedCount={progress.completed}
              onPrev={handlePrev}
              onNext={handleNext}
              onComplete={handleComplete}
              onSelect={handleSelectFromSchedule}
              onSwap={handleSwap}
              canSwap={swapAlternates.length > 0}
              glowRefs={glowRefs}
            />
          )}
        </div>
      </div>

      {showRestDay && <RestDayPopup onDismiss={() => setShowRestDay(false)} />}
    </div>
  );
};

export default TrainPage;
