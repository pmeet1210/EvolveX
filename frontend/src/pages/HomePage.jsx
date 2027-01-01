import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/globals.css'; 

const HomePage = () => {
  const navigate = useNavigate();

  // Your original intersection observer for the scroll animations - UNTOUCHED
  useEffect(() => {
    const els = document.querySelectorAll('.rv-up, .rv-left, .rv-down, .rv-scale');
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) e.target.classList.add('in');
      });
    }, { threshold: 0.15 });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div style={{ background: '#0a0a0c', color: '#f2f0ec', minHeight: '100vh' }}>
      
      {/* HERO SECTION with Background Image */}
      <div style={{ position: 'relative', minHeight: '600px', display: 'flex', flexDirection: 'column' }}>
        
        {/* Background Image & Gradient Overlay */}
        <div style={{ 
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1,
          backgroundImage: 'url("https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=2070&auto=format&fit=crop")',
          backgroundSize: 'cover', backgroundPosition: 'center'
        }}></div>
        <div style={{ 
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 2,
          background: 'linear-gradient(to bottom, rgba(10,10,12,0.3) 0%, #0a0a0c 100%)' 
        }}></div>

        <div style={{ position: 'relative', zIndex: 5, textAlign: 'center', padding: '120px 40px 0' }}>
          <div className="eyebrow rv-up">PERFORMANCE TRAINING</div>
          <h1 className="h2 rv-up" style={{ fontSize: '64px', transitionDelay: '100ms' }}>STAY IN<br/>YOUR FOCUS.</h1>
        </div>
        
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 5, padding: '0 40px 40px' }}>
          {/* Your original glassmorphism card - UNTOUCHED */}
          <div className="mcard rv-up" style={{ padding: '24px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transitionDelay: '200ms' }}>
            <div>
              <p className="sub" style={{ marginBottom: '12px' }}>Every rep tracked. Every set counted. Engineered for serious results.</p>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-p" onClick={() => navigate('/join')}>JOIN NOW</button>
                <button className="btn btn-s">EXPLORE</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* NUTRITION PREVIEW */}
      <div className="sect rv-scale" style={{ textAlign: 'center', padding: '100px 40px' }}>
        <div className="eyebrow">04 — NUTRITION</div>
        <h2 className="h2">Eat for your goal,<br/>not just today</h2>
        <p className="sub" style={{ margin: '0 auto 40px' }}>
          Meal ideas that match what you're training for.
        </p>
        
        {/* New Image Integration within a Glassmorphism wrapper */}
        <div className="mcard" style={{ maxWidth: '600px', margin: '0 auto 40px', padding: '8px' }}>
          <img 
            src="https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=2053&auto=format&fit=crop" 
            alt="Healthy meal prep" 
            style={{ width: '100%', height: 'auto', borderRadius: '12px', display: 'block' }} 
          />
        </div>

        <button className="btn btn-p" onClick={() => navigate('/join')}>
          Get Your Custom Plan <span className="arw">→</span>
        </button>
      </div>

    </div>
  );
};

export default HomePage;