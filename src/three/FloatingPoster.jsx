import { useRef } from 'react';
import './CarouselStage.css';

/**
 * Floating 3D Poster with mouse/touch-follow tilt, dynamic specular glare,
 * gentle floating motion, and full reduced-motion support.
 * Uses crisp DOM <img> inside a 3D perspective container so AniList posters
 * are never blocked by CORS restrictions on WebGL textures.
 */
export default function FloatingPoster({ imageUrl, alt, reducedMotion = false }) {
  const cardRef = useRef(null);

  const handleMove = (e) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotY = (x - 0.5) * 18;
    const rotX = (0.5 - y) * 14;
    cardRef.current.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(12px)`;
    cardRef.current.style.setProperty('--glare-x', `${(x * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty('--glare-y', `${(y * 100).toFixed(1)}%`);
  };

  const handleLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0px)';
  };

  return (
    <div
      className="floating-poster-shell"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div
        ref={cardRef}
        className={`floating-poster-card ${reducedMotion ? 'floating-poster-card--static' : ''}`}
        style={{ transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}
      >
        {imageUrl ? <img src={imageUrl} alt={alt} /> : null}
        {!reducedMotion && <span className="floating-poster-glare" aria-hidden="true" />}
      </div>
    </div>
  );
}
