// frontend/src/services/dashboardService.js
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function authHeaders(extra = {}) {
  const token = localStorage.getItem('token');
  return { Authorization: `Bearer ${token}`, ...extra };
}

export async function getOverview() {
  const res = await fetch(`${API_URL}/api/dashboard/overview`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to load dashboard');
  return res.json();
}

export async function getGlimpse() {
  const res = await fetch(`${API_URL}/api/dashboard/glimpse`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to load glimpse');
  return res.json();
}

export async function updateMetrics(updates) {
  const res = await fetch(`${API_URL}/api/dashboard/metrics`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error('Failed to update metrics');
  return res.json();
}

export async function logToday(fields) {
  const res = await fetch(`${API_URL}/api/dashboard/log`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(fields),
  });
  if (!res.ok) throw new Error('Failed to log progress');
  return res.json();
}

export async function updateChallenge(id, currentValue) {
  const res = await fetch(`${API_URL}/api/dashboard/challenges/${id}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ currentValue }),
  });
  if (!res.ok) throw new Error('Failed to update challenge');
  return res.json();
}
