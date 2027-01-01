// frontend/src/pages/SchedulePage.jsx
// The week, one connected path top to bottom — same generator Train reads
// from (see backend/workouts/utils/calculations.js#generateWeekPlan), so
// what's previewed here is guaranteed to be exactly what Train loads when
// a day gets picked. Nothing here is stored or computed client-side beyond
// which accordion is open; the week itself is one read from /api/workouts/week.
//
// Motion language borrows a few specific things from racing.porsche.com
// without borrowing its scroll-jacking — that's a deliberately-avoided
// pattern here after the perf work on Train (see decision log): a pinned/
// hijacked scroll section is exactly the kind of thing that reintroduces
// jank on lower-end devices. What's actually reused is cheaper and more
// broadly compatible:
//   - staggered word-by-word headline reveal on load (same mechanic as
//     WorkoutPlayer's player-name)
//   - stat numbers that count up once, driven by useCountUp
//   - a connecting line that fills in as you scroll toward today
//   - each day card entering via IntersectionObserver (useRevealAnimations'
//     .rv-up), staggered by index — sequential-reveal choreography without
//     hijacking the scrollbar
//   - a subtle cursor-tilt on the hero card (existing tilt()/resetTilt()
//     utility, GPU-only transform writes, same technique already proven
//     cheap on PostLoginHomePage's cards)
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/theme.css';
import './SchedulePage.css';
import { useAuth } from '../context/AuthContext';
import { useMetrics } from '../context/MetricsContext';
import { tilt, resetTilt, spot, triggerRipple } from '../hooks/useRevealAnimations';
import { useCountUp } from '../hooks/useCountUp';
import { getWeekWorkout } from '../services/workoutService';

const GOAL_LABELS = { lose_fat: 'Fat Loss', build_muscle: 'Build Muscle', maintain: 'Maintain' };
const LEVEL_LABELS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

function formatDateLabel(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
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

const SchedulePage = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { user } = useMetrics();

  const [week, setWeek] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [openIdx, setOpenIdx] = useState(null);
  // Which day rows have scrolled into view — tracked in React state instead
  // of the shared useRevealAnimations hook, which reveals by calling
  // element.classList.add('in') directly on the DOM node. That's fine for
  // content that only ever renders once, but this page re-renders every
  // row on every click (toggling which day is open) — and React sets each
  // row's className to exactly what JSX computes on every render, which
  // never included 'in' to begin with. So every click was silently
  // stripping every row's reveal class in one shot: the card was still
  // there and still clickable, just snapped back to opacity:0 instantly.
  // Keeping "is this row revealed" as real React state means it survives
  // re-renders the normal way, the same as any other piece of UI state.
  const [revealed, setRevealed] = useState(() => new Set());
  const rowRefs = useRef({});

  // Exact pixel height of each day's exercise list — kept continuously
  // correct via ResizeObserver rather than measured once, since content can
  // change (a day's exercises could differ) and this way there's never a
  // stale number. Real cause of the clipped Start button, found on review:
  // .jexpand-inner had both padding-top AND margin-top set (14px each,
  // margin was leftover from an earlier version) — scrollHeight (what
  // ResizeObserver reads) includes an element's own padding but NOT its
  // margin, so every single measurement came back exactly 14px short of
  // the real rendered height. Removed the redundant margin — see
  // SchedulePage.css.
  //
  // The box's height transitions to this measured number, synced in timing
  // with .jexpand-inner's own transform:scaleY()+opacity reveal (see
  // SchedulePage.css) so the box growing and the content unfurling inside
  // it read as one continuous motion.
  const expandRefs = useRef({});
  const [expandHeights, setExpandHeights] = useState({});

  useEffect(() => {
    if (!week) return undefined;
    const els = Object.values(expandRefs.current).filter(Boolean);
    if (!els.length) return undefined;

    const ro = new ResizeObserver((entries) => {
      setExpandHeights((prev) => {
        let changed = false;
        const next = { ...prev };
        entries.forEach((entry) => {
          const date = entry.target.dataset.expandDate;
          const h = entry.target.scrollHeight;
          if (next[date] !== h) {
            next[date] = h;
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    });
    els.forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [week]);

  const heroRef = useRef(null);
  const adaptiveBgRef = useRef(null);

  useEffect(() => {
    if (!week) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const date = entry.target.dataset.date;
          setRevealed((prev) => (prev.has(date) ? prev : new Set(prev).add(date)));
        });
      },
      { threshold: 0.12 }
    );
    Object.values(rowRefs.current).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [week]);

  // Hooks must run unconditionally on every render — these were previously
  // placed after the loading/error early-returns below, which meant they
  // simply wouldn't run at all while loading, then would suddenly start
  // running once data arrived: a change in hook call order between
  // renders, which is exactly what React's Rules of Hooks forbid and can
  // corrupt state on any hook below it. Computed up front instead, with
  // `week` guarded so they're inert (0) until data actually loads.
  const trainableDays = week ? week.days.filter((d) => !d.isRestDay) : [];
  const daysCompleted = week ? trainableDays.filter((d) => d.progress.total > 0 && d.progress.completed === d.progress.total).length : 0;
  const exercisesLogged = week ? week.days.reduce((sum, d) => sum + d.progress.completed, 0) : 0;
  const daysCount = useCountUp(daysCompleted, !!week, 1400);
  const exCount = useCountUp(exercisesLogged, !!week, 1600);

  useEffect(() => {
    document.title = 'Schedule — EvolveX';
    load();
  }, []);

  const load = async () => {
    try {
      setLoading(true);
      const data = await getWeekWorkout();
      setWeek(data);
      setError(null);
      const todayIdx = data.days.findIndex((d) => d.isToday);
      setOpenIdx(todayIdx === -1 ? null : todayIdx);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase();
  const hasPhoto = !!user?.profilePicture;
  const avatarVideoSrc = getAvatarVideoSrc(user);

  if (loading) {
    return (
      <div className="schedule-page">
        <div className="train-loading">
          <span className="pulse-dot" />
          <span>Loading your week...</span>
        </div>
      </div>
    );
  }

  if (error || !week) {
    return (
      <div className="schedule-page">
        <div className="train-loading">Couldn't load your schedule. {error}</div>
      </div>
    );
  }

  const todayIdx = week.days.findIndex((d) => d.isToday);
  const weekPct = todayIdx === -1 ? 0 : Math.round(((todayIdx + 1) / 7) * 100);

  const goalLabel = GOAL_LABELS[user?.goal] || null;
  const levelLabel = LEVEL_LABELS[user?.activityLevel] || null;

  const goToDay = (day) => {
    if (day.isRestDay) return;
    navigate(`/train?date=${day.date}`);
  };

  return (
    <div className="schedule-page">
      <div className="adaptive-bg-fill" ref={adaptiveBgRef} style={{ backgroundColor: '#8de0a8' }} />
      <div className="adaptive-bg-vignette" />
      <div className="dash-bg-grain" />

      <div className="nav-bar" style={{ position: 'relative', zIndex: 2 }}>
        <span className="logo">EvolveX</span>
        <div style={{ display: 'flex', gap: 24 }}>
          <span className="nav-link" onClick={() => navigate('/')}>Home</span>
          <span className="nav-link" onClick={() => navigate('/train')}>Train</span>
          <span className="nav-link on">Schedule</span>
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

      <div className="schedule-body">
        {/* ===== Hero — staggered headline, count-up stats, cursor tilt ===== */}
        <div
          className="sch-hero"
          ref={heroRef}
          onMouseMove={(e) => tilt(e, heroRef.current, 3)}
          onMouseLeave={() => resetTilt(heroRef.current)}
        >
          <div className="glass-mask"><div className="glass-fill liquid-distort" /><div className="glass-caustic-layer" /></div>
          <div className="glass-meniscus" />
          <div className="sch-hero-content">
            <div className="sch-hero-top">
              <div>
                <div className="sch-hero-eyebrow">
                  {[levelLabel, goalLabel].filter(Boolean).join(' · ') || 'This week'}
                </div>
                <h1 className="sch-hero-title">
                  {'Your Week'.split(' ').map((word, i) => (
                    <span key={i} className="sch-hero-word" style={{ animationDelay: `${i * 90}ms` }}>
                      {word}&nbsp;
                    </span>
                  ))}
                </h1>
              </div>
              <div className="sch-hero-stats">
                <div className="sch-stat">
                  <div className="sch-stat-num">{daysCount}<span className="sch-stat-of">/{trainableDays.length}</span></div>
                  <div className="sch-stat-label">Days trained</div>
                </div>
                <div className="sch-stat-divider" />
                <div className="sch-stat">
                  <div className="sch-stat-num">{exCount}</div>
                  <div className="sch-stat-label">Exercises logged</div>
                </div>
              </div>
            </div>
            <div className="sch-progress">
              <span className="sch-progress-label">
                {todayIdx === -1 ? 'Outside this week' : `Day ${todayIdx + 1} of 7`}
              </span>
              <div className="sch-progress-track">
                <div className="sch-progress-fill" style={{ width: `${weekPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* ===== The path — one connected line, one card per day ===== */}
        <div className="journey">
          <div className="journey-line">
            <div className="journey-line-fill" style={{ height: `${weekPct}%` }} />
          </div>

          {week.days.map((day, i) => {
            const isOpen = openIdx === i;
            const fullyDone = !day.isRestDay && day.progress.total > 0 && day.progress.completed === day.progress.total;
            return (
              <div
                key={day.date}
                ref={(el) => { rowRefs.current[day.date] = el; }}
                data-date={day.date}
                className={`jrow rv-up${revealed.has(day.date) ? ' in' : ''}${fullyDone ? ' is-done' : ''}${day.isToday ? ' is-today' : ''}${isOpen ? ' is-open' : ''}${day.isRestDay ? ' is-rest' : ''}`}
                style={{ transitionDelay: `${Math.min(i * 110, 700)}ms` }}
              >
                <div className="jnode">{fullyDone ? (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                ) : (i + 1)}</div>

                <div
                  className="jcard"
                  onClick={(e) => { spot(e, e.currentTarget); setOpenIdx(isOpen ? null : i); }}
                  onMouseMove={(e) => spot(e, e.currentTarget)}
                >
                  {/* liquid-distort restored — the earlier removal was a
                      misdiagnosis. The actual bug (see the reveal-state fix)
                      was React wiping every row's reveal class on every
                      click; it had nothing to do with this filter or with
                      the card resizing, and reproduced identically in Chrome,
                      which ruled out the Safari/WebKit filter theory
                      entirely. No reason left to keep the wobble off here. */}
                  <div className="glass-mask"><div className="glass-fill liquid-distort" /><div className="glass-caustic-layer" /></div>
                  <div className="glass-meniscus" />
                  <div className="jcard-content">
                    <div className="jcard-top">
                      <div>
                        <div className="jc-day">{day.weekday}{day.isToday ? ' · TODAY' : ''} · {formatDateLabel(day.date)}</div>
                        <div className="jc-split">{day.isRestDay ? 'Rest Day' : day.dayLabel}</div>
                        <div className="jc-meta">
                          {day.isRestDay ? 'Recovery — light stretching or a walk' : `${day.exercises.length} exercises · ~${day.estMinutes} min`}
                        </div>
                      </div>
                      {!day.isRestDay && (
                        <svg className="jc-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      )}
                    </div>

                    {!day.isRestDay && (
                      <div className="jexpand" style={{ height: isOpen ? `${expandHeights[day.date] ?? 0}px` : '0px' }}>
                        <div className="jexpand-inner" data-expand-date={day.date} ref={(el) => { expandRefs.current[day.date] = el; }}>
                          {day.exercises.map((ex) => (
                            <div className="je-row" key={ex.slug}>
                              <span className={`je-dot${ex.completed ? ' is-done' : ''}`} />
                              <span className="je-name">{ex.name}</span>
                              <span className="je-sub">{ex.sets} × {ex.reps}</span>
                            </div>
                          ))}
                          <button
                            type="button"
                            className="j-start liquid-press"
                            onClick={(e) => { e.stopPropagation(); triggerRipple(e, e.currentTarget); goToDay(day); }}
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                            {day.isToday ? 'Continue' : 'Start this workout'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SchedulePage;
