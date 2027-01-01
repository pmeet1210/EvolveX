// frontend/src/App.jsx
// Root router â€” "/" renders PreLoginHomePage or PostLoginHomePage
// depending on AuthContext.isAuthenticated

import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { MetricsProvider } from './context/MetricsContext';

import PreLoginHomePage from './pages/PreLoginHomePage';
import PostLoginHomePage from './pages/PostLoginHomePage';
import ProfilePage from './pages/ProfilePage';
import DashboardPage from './pages/DashboardPage';
import TrainPage from './pages/TrainPage';
import SchedulePage from './pages/SchedulePage';
import JoiningPage from './pages/JoiningPage';
import AdminPage from './pages/AdminPage';
import { NutritionPage } from './features/nutrition-menu';
import LiquidGlassDefs from './components/common/LiquidGlassDefs';
import LaunchIntro from './components/common/LaunchIntro';

function RootRoute() {
  const { isAuthenticated, checking } = useAuth();

  if (checking) return null; // or a splash/loading screen

  return isAuthenticated ? <PostLoginHomePage /> : <PreLoginHomePage />;
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, checking } = useAuth();
  if (checking) return null;
  if (!isAuthenticated) {
    window.location.href = '/';
    return null;
  }
  return children;
}

function App() {
  return (
    <AuthProvider>
      <MetricsProvider>
        <LiquidGlassDefs />

        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route
              path="/"
              element={
                <LaunchIntro>
                  <RootRoute />
                </LaunchIntro>
              }
            />
            <Route path="/join" element={<JoiningPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route
              path="/menu"
              element={
                <ProtectedRoute>
                  <NutritionPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/train"
              element={
                <ProtectedRoute>
                  <TrainPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/schedule"
              element={
                <ProtectedRoute>
                  <SchedulePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </MetricsProvider>
    </AuthProvider>
  );
}

export default App;


