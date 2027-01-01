// frontend/src/services/userService.js
// User profile API helpers.

const API_URL =
  process.env.REACT_APP_API_URL || 'http://localhost:5000';

function getAuthHeaders() {
  const token = localStorage.getItem('token');

  if (!token) {
    throw new Error('Not authenticated');
  }

  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function getCurrentUser() {
  const response = await fetch(
    `${API_URL}/api/accounts/user`,
    {
      headers: getAuthHeaders(),
    }
  );

  if (!response.ok) {
    throw new Error('Failed to fetch user');
  }

  return response.json();
}

export async function updateProfile(updates) {
  const response = await fetch(
    `${API_URL}/api/accounts/profile`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: JSON.stringify(updates),
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => null);

    throw new Error(
      data?.message || 'Failed to update profile'
    );
  }

  return response.json();
}

export async function uploadProfilePhoto(file) {
  if (!(file instanceof File)) {
    throw new Error('Please select a valid image.');
  }

  const formData = new FormData();

  formData.append('profilePicture', file);

  const response = await fetch(
    `${API_URL}/api/accounts/profile/photo`,
    {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData,
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || 'Failed to upload profile picture'
    );
  }

  return data;
}

export async function removeProfilePhoto() {
  const response = await fetch(
    `${API_URL}/api/accounts/profile/photo`,
    {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || 'Failed to remove profile picture'
    );
  }

  return data;
}