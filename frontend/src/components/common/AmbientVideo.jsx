// frontend/src/components/common/AmbientVideo.jsx
// A video that bleeds into the page instead of sitting in a bordered box.
// Three things make this work together: (1) no card/border wrapping it,
// (2) a radial mask that fades the edges to transparent, (3) a dark tint
// overlay so raw footage reads as part of the same designed surface.
//
// Usage:
//   <AmbientVideo src="/videos/training-showcase.mp4" side="left" />
//   <AmbientVideo src="/videos/nutrition-showcase.mp4" side="right" />

import React, { useRef, useEffect } from 'react';
import './AmbientVideo.css';

const AmbientVideo = ({ src, poster, side = 'left' }) => {
  const videoRef = useRef(null);
  const containerRef = useRef(null);

  // Only play once the video is actually visible — matters when you have
  // 2+ autoplaying videos on one page
  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {}); // catch autoplay-blocked edge cases
        } else {
          video.pause();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(container);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={containerRef} className={`ambient-video-wrap side-${side}`}>
      <video
        ref={videoRef}
        className="ambient-video"
        muted
        loop
        playsInline
        poster={poster}
      >
        <source src={src} type="video/mp4" />
      </video>
      <div className="ambient-video-mask" />
      <div className="ambient-video-tint" />
    </div>
  );
};

export default AmbientVideo;