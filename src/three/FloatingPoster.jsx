import { useRef } from 'react';

/**
 * Interactive 3D Floating Poster for Anime Detail pages.
 * Uses smooth pointer-follow perspective tilt, dynamic specular sheen,
 * and clean shadow depth so official AniList artwork is always crisp
 * and never sliced by colliding WebGL geometry.
 */
export default function FloatingPoster({ imageUrl, alt, reducedMotion = false }) {
  const cardRef = useRef(null);
  const glareRef = useRef(null);

  const handleMove = (e) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotY = (x - 0.5) * 18;
    const rotX = (0.5 - y) * 14;
    cardRef.current.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.02, 1.02, 1.02)`;
    if (glareRef.current) {
      glareRef.current.style.background = `radial-gradient(circle at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, rgba(255,246,225,0.22), transparent 58%)`;
    }
  };

  const handleLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    if (glareRef.current) {
      glareRef.current.style.background = 'none';
    }
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: 295,
        aspectRatio: '2 / 3',
      }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div
        ref={cardRef}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: 14,
          overflow: 'hidden',
          background: '#191C25',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          boxShadow: '0 32px 72px rgba(0, 0, 0, 0.78), 0 0 42px rgba(242, 166, 90, 0.14)',
          transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg)',
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={alt}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : null}
        {!reducedMotion && (
          <span
            ref={glareRef}
            aria-hidden="true"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          />
        )}
      </div>
    </div>
  );
}
