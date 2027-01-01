// frontend/src/services/authService.js
// All auth-related API calls live here — JoiningPage and (later) LoginPage
// both import from this file instead of calling fetch() directly.

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export async function joinAccount(formData) {
  // formData must be a FormData instance (handles the profile picture upload)
  const response = await fetch(`${API_URL}/api/accounts/join`, {
    method: 'POST',
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || 'Failed to create account');
    error.fieldErrors = data.errors || {};
    throw error;
  }

  return data; // { success, message, user, token }
}

export async function loginAccount(username, password) {
  const response = await fetch(`${API_URL}/api/accounts/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Login failed');
  }

  return data; // { success, message, user, token }
}