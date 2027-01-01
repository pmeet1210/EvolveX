// frontend/src/components/dashboard/SkeletonDashboard.jsx
// Shimmer skeleton matching the real dashboard's grid shape, shown while
// MetricsContext is loading — replaces the plain "Loading..." text.
import React from 'react';

const SkeletonDashboard = () => (
  <div className="dash-page">
    <div className="dash-header">
      <div>
        <div className="skel" style={{ width: 90, height: 12, marginBottom: 10 }} />
        <div className="skel" style={{ width: 220, height: 26 }} />
      </div>
      <div className="skel" style={{ width: 180, height: 42, borderRadius: 100 }} />
    </div>
    <div className="dash-grid">
      <div className="dcard" style={{ padding: 22, height: 210 }}>
        <div className="skel" style={{ width: '100%', height: '100%' }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="dcard skel" style={{ height: 62 }} />
        ))}
      </div>
      <div className="dcard" style={{ padding: 22, height: 260 }}>
        <div className="skel" style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
      </div>
    </div>
    <div className="dash-grid-lower">
      <div className="dcard skel" style={{ height: 220 }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="dcard skel" style={{ height: 110 }} />
        <div className="dcard skel" style={{ height: 90 }} />
      </div>
    </div>
  </div>
);

export default SkeletonDashboard;
