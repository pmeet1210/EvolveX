// frontend/src/features/nutrition-menu/NutritionPage.jsx
// Page wrapper for the Side Table menu: the same top navigation the other
// pages use, with "Nutrition" marked active, then the menu itself.
import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../../styles/theme.css';
import { useAuth } from '../../context/AuthContext';
import SideTableMenu from './SideTableMenu';

export default function NutritionPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  return (
    <div style={{ minHeight: '100vh' }}>
      <div className="nav-bar" style={{ position: 'sticky', top: 0, zIndex: 100 }}>
        <span className="logo">EvolveX</span>
        <div style={{ display: 'flex', gap: 24 }}>
          <span className="nav-link" onClick={() => navigate('/')}>Home</span>
          <span className="nav-link" onClick={() => navigate('/train')}>Train</span>
          <span className="nav-link" onClick={() => navigate('/schedule')}>Schedule</span>
          <span className="nav-link on">Nutrition</span>
          <span className="nav-link" onClick={() => navigate('/dashboard')}>Track</span>
          <span className="nav-link" onClick={() => navigate('/profile')}>Profile</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <span className="nav-link" onClick={() => { logout(); navigate('/'); }} title="Log out">
            Log Out
          </span>
        </div>
      </div>
      <SideTableMenu fullWidth title="" />
    </div>
  );
}
