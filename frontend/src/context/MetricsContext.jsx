// frontend/src/context/MetricsContext.jsx
// Single owner of dashboard data. Fetches once on login, and every consumer
// (DashboardPage, PostLoginHomePage's 03 PROGRESS glimpse, future profile
// displays) reads from here instead of holding its own stale copy.

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { getOverview, updateMetrics as apiUpdateMetrics, logToday as apiLogToday } from '../services/dashboardService';
import { useAuth } from './AuthContext';

const MetricsContext = createContext(null);

export function MetricsProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState(null); // { user, metrics, challenges }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshMetrics = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await getOverview();
      setData(res);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) refreshMetrics();
    else {
      setData(null);
      setLoading(false);
    }
  }, [isAuthenticated, refreshMetrics]);

  const updateProfile = async (updates) => {
    const res = await apiUpdateMetrics(updates);
    setData(res);
    return res;
  };

  const logProgress = async (fields) => {
    const res = await apiLogToday(fields);
    setData(res);
    return res;
  };

  return (
    <MetricsContext.Provider
      value={{
        user: data?.user || null,
        metrics: data?.metrics || null,
        challenges: data?.challenges || [],
        loading,
        error,
        refreshMetrics,
        updateProfile,
        logProgress,
      }}
    >
      {children}
    </MetricsContext.Provider>
  );
}

export function useMetrics() {
  return useContext(MetricsContext);
}
