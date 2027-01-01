// frontend/src/services/adminService.js
// All admin dashboard API calls. The admin key is kept in sessionStorage
// (not localStorage) so it clears when the browser tab closes — this is
// an operator tool, not a persistent user session.

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export function getAdminKey() {
  return sessionStorage.getItem('adminKey');
}

export function setAdminKey(key) {
  sessionStorage.setItem('adminKey', key);
}

export function clearAdminKey() {
  sessionStorage.removeItem('adminKey');
}

export async function adminLogin(key) {
  const response = await fetch(`${API_URL}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Invalid admin key');
  setAdminKey(key);
  return data;
}

function authHeaders() {
  return { 'x-admin-key': getAdminKey() || '' };
}

export async function getAllUsers({ page = 1, limit = 20, goal, activityLevel, sortBy, sortOrder } = {}) {
  const params = new URLSearchParams({ page, limit });
  if (goal) params.append('goal', goal);
  if (activityLevel) params.append('activityLevel', activityLevel);
  if (sortBy) params.append('sortBy', sortBy);
  if (sortOrder) params.append('sortOrder', sortOrder);

  const response = await fetch(`${API_URL}/api/admin/users?${params}`, { headers: authHeaders() });
  if (response.status === 401) throw new Error('UNAUTHORIZED');
  return response.json();
}

export async function getStatistics() {
  const response = await fetch(`${API_URL}/api/admin/statistics`, { headers: authHeaders() });
  if (response.status === 401) throw new Error('UNAUTHORIZED');
  return response.json();
}

export async function searchUsers(query) {
  const response = await fetch(`${API_URL}/api/admin/search?query=${encodeURIComponent(query)}`, {
    headers: authHeaders(),
  });
  if (response.status === 401) throw new Error('UNAUTHORIZED');
  return response.json();
}

export async function deleteUser(id) {
  const response = await fetch(`${API_URL}/api/admin/users/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (response.status === 401) throw new Error('UNAUTHORIZED');
  return response.json();
}