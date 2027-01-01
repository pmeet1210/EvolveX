// frontend/src/pages/AdminPage.jsx
// Route: /admin
// Separate from regular login — protected by ADMIN_SECRET (backend/.env),
// not by any user account. Key is entered once per browser tab.

import React, { useState, useEffect, useCallback } from 'react';
import '../styles/theme.css';
import './AdminPage.css';
import {
  getAdminKey,
  adminLogin,
  getAllUsers,
  getStatistics,
  searchUsers,
  deleteUser,
} from '../services/adminService';

const AdminPage = () => {
  const [unlocked, setUnlocked] = useState(!!getAdminKey());
  const [keyInput, setKeyInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, statsRes] = await Promise.all([
        getAllUsers({ page, limit: 20 }),
        getStatistics(),
      ]);
      setUsers(usersRes.data || []);
      setStats(statsRes.data || null);
    } catch (err) {
      if (err.message === 'UNAUTHORIZED') {
        setUnlocked(false);
      }
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (unlocked) loadData();
  }, [unlocked, loadData]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      await adminLogin(keyInput);
      setUnlocked(true);
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSearch = async (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (query.length > 2) {
      const res = await searchUsers(query);
      setUsers(res.data || []);
    } else if (query === '') {
      loadData();
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete ${name}'s account? This can't be undone.`)) return;
    await deleteUser(id);
    loadData();
  };

  if (!unlocked) {
    return (
      <div className="admin-gate">
        <form className="admin-gate-card" onSubmit={handleLogin}>
          <div className="logo" style={{ marginBottom: 20 }}>EvolveX Admin</div>
          <p className="sub" style={{ marginBottom: 20 }}>
            Enter the admin key to manage user accounts.
          </p>
          <input
            type="password"
            placeholder="Admin key"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            className="admin-gate-input"
            autoFocus
          />
          {loginError && <div className="error-text" style={{ marginTop: 8 }}>{loginError}</div>}
          <button className="btn btn-p" style={{ width: '100%', justifyContent: 'center', marginTop: 16 }} disabled={loggingIn}>
            {loggingIn ? 'Checking...' : 'Unlock Dashboard'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="nav-bar">
        <span className="logo">EvolveX Admin</span>
        <span className="nav-link" style={{ color: 'rgba(255,255,255,.4)' }}>
          {stats?.total ?? 0} registered users
        </span>
      </div>

      <div className="admin-content">
        {stats && (
          <div className="admin-stats-grid">
            <div className="mcard admin-stat-card">
              <div className="field-label">TOTAL USERS</div>
              <div className="admin-stat-value">{stats.total}</div>
            </div>
            <div className="mcard admin-stat-card">
              <div className="field-label">AVG AGE</div>
              <div className="admin-stat-value">{stats.averageAge?.toFixed(1)}</div>
            </div>
            <div className="mcard admin-stat-card">
              <div className="field-label">AVG WEIGHT</div>
              <div className="admin-stat-value">{stats.averageWeight?.toFixed(1)} kg</div>
            </div>
            <div className="mcard admin-stat-card">
              <div className="field-label">AVG BMI</div>
              <div className="admin-stat-value">{stats.averageBmi?.toFixed(1)}</div>
            </div>
          </div>
        )}

        <input
          type="text"
          placeholder="Search by name or email..."
          value={searchQuery}
          onChange={handleSearch}
          className="admin-search-input"
        />

        <div className="mcard admin-table-wrap">
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'rgba(255,255,255,.5)' }}>Loading...</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Age</th>
                  <th>Goal</th>
                  <th>Activity</th>
                  <th>BMI</th>
                  <th>Joined</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.firstName} {u.lastName}</td>
                    <td>{u.age}</td>
                    <td style={{ textTransform: 'capitalize' }}>{u.goal?.replace('_', ' ')}</td>
                    <td style={{ textTransform: 'capitalize' }}>{u.activityLevel}</td>
                    <td>{u.bmi?.toFixed(1)}</td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      <button className="admin-delete-btn" onClick={() => handleDelete(u.id, u.firstName)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: 30, color: 'rgba(255,255,255,.4)' }}>No users found</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="admin-pagination">
          <button className="btn btn-s" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
            Previous
          </button>
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,.5)' }}>Page {page}</span>
          <button className="btn btn-s" onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminPage;