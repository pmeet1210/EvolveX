// frontend/src/services/workoutService.js
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function authHeaders(extra = {}) {
  const token = localStorage.getItem('token');
  return { Authorization: `Bearer ${token}`, ...extra };
}

export async function getTodayWorkout() {
  const res = await fetch(`${API_URL}/api/workouts/today`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to load today\'s workout');
  return res.json();
}

// Powers the Schedule page — one call, whole week, each day already
// shaped with its full exercise list (see backend/workouts/utils/
// calculations.js#generateWeekPlan), so Schedule never needs a second
// round-trip to preview a day's exercises.
export async function getWeekWorkout(start) {
  const qs = start ? `?start=${start}` : '';
  const res = await fetch(`${API_URL}/api/workouts/week${qs}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to load this week\'s schedule');
  return res.json();
}

// What Train calls when it's opened from a Schedule day-pick instead of
// its default "today" landing (see TrainPage.jsx's ?date= handling) —
// same shape as getTodayWorkout, any date.
export async function getDayWorkout(date) {
  const res = await fetch(`${API_URL}/api/workouts/day/${date}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to load that day\'s workout');
  return res.json();
}

export async function getExerciseLibrary() {
  const res = await fetch(`${API_URL}/api/workouts/library`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to load exercise library');
  return res.json();
}

export async function toggleExerciseComplete(slug, date) {
  const qs = date ? `?date=${date}` : '';
  const res = await fetch(`${API_URL}/api/workouts/complete/${slug}${qs}`, {
    method: 'POST',
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to update exercise status');
  return res.json();
}


