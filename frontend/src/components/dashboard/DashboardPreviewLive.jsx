// frontend/src/components/dashboard/DashboardPreviewLive.jsx
// Fully interactive dashboard demo for the prelogin marketing page — reuses
// real dashboard components with a fixed sample dataset. No backend calls;
// hover/scroll animations work exactly like the real thing.
import React from 'react';
import ActivityBarChart from './ActivityBarChart';
import OverviewRing from './OverviewRing';
import { spot } from '../../hooks/useRevealAnimations';

const DEMO_BARS = [
  { day: 'Sun', date: 'd0', percent: 63 },
  { day: 'Mon', date: 'd1', percent: 55 },
  { day: 'Tue', date: 'd2', percent: 78 },
  { day: 'Wed', date: 'd3', percent: 70 },
  { day: 'Thu', date: 'd4', percent: 40 },
  { day: 'Fri', date: 'd5', percent: 65 },
  { day: 'Sat', date: 'd6', percent: 30 },
];

const DEMO_SEGMENTS = [
  { value: 1780, target: 2400, unit: '' },
  { value: 96, target: 150, unit: 'g' },
  { value: 140, target: 220, unit: 'g' },
];

const DashboardPreviewLive = () => (
  <div className="dcard rv-up preview-image" style={{ padding: 26, position: 'relative' }} onMouseMove={(e) => spot(e, e.currentTarget)}>
    <div className="dash-card-title">
      <h3>Activity</h3>
      <div style={{ display: 'flex', gap: 8 }}>
        <span className="tag">Sample Data</span>
        <span className="tag">Weekly</span>
      </div>
    </div>
    <ActivityBarChart bars={DEMO_BARS} />
    <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
      <OverviewRing segments={DEMO_SEGMENTS} />
    </div>
  </div>
);

export default DashboardPreviewLive;
