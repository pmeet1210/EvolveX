// frontend/src/components/train/RestDayPopup.jsx
// Lightweight centered popup for rest days — deliberately not a full
// alternate page state, just a calm interrupt reusing the same glass/blur
// language as .toast, scaled up slightly with a CTA to browse anyway.

import React from 'react';
import { useNavigate } from 'react-router-dom';
import MagneticButton from '../common/MagneticButton';

const RestDayPopup = ({ onDismiss }) => {
  const navigate = useNavigate();

  return (
    <div className="restday-backdrop" onClick={onDismiss}>
      <div className="restday-card dcard" onClick={(e) => e.stopPropagation()}>
        <div className="restday-icon">☾</div>
        <div className="restday-title">Today's a rest day</div>
        <p className="sub" style={{ margin: '0 auto 22px', maxWidth: 320 }}>
          Recovery is part of the plan. Your next scheduled session picks back up tomorrow.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button type="button" className="btn btn-s" onClick={onDismiss}>
            Got it
          </button>
          <MagneticButton className="btn btn-p" onClick={() => navigate('/')}>
            Back Home
          </MagneticButton>
        </div>
      </div>
    </div>
  );
};

export default RestDayPopup;

