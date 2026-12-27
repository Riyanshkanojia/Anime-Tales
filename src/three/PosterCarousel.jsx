import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { getAnimeTitle } from '../utils/format';
import './CarouselStage.css';

function AtmosphericBackdrop({ pointerRef }) {
  const ringRef = useRef();
  const innerRingRef = useRef();

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (ringRef.current) {
      ringRef.current.rotation.z += dt * 0.08;
      ringRef.current.rotation.y =
        ringRef.current.rotation.y * 0.94 + pointerRef.current.x * 0.18 * 0.06;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z -= dt * 0.05;
      innerRingRef.current.position.y =
        -1.55 + Math.sin(state.clock.elapsedTime * 0.5) * 0.08;
    }
  });

  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 1.5, 4]} intensity={1.2} distance={14} color="#F2A65A" />
      <pointLight position={[-4, -2, 2]} intensity={0.5} distance={12} color="#6b78ff" />

      {/* Subtle atmospheric orbital halo */}
      <mesh ref={ringRef} position={[0, 0.15, -3.5]}>
        <torusGeometry args={[4.4, 0.018, 12, 96]} />
        <meshBasicMaterial color="#F2A65A" transparent opacity={0.14} />
      </mesh>
      <mesh ref={innerRingRef} position={[0, -1.55, -2.2]} rotation={[Math.PI / 2.2, 0, 0]}>
        <torusGeometry args={[3.4, 0.014, 10, 80]} />
        <meshBasicMaterial color="#F5F3EF" transparent opacity={0.07} />
      </mesh>

      <Sparkles
        count={42}
        scale={[14, 6, 6]}
        size={1.65}
        speed={0.22}
        opacity={0.34}
        color="#F2A65A"
      />
    </>
  );
}

/**
 * Interactive 3D Poster Carousel.
 * Combines a real React Three Fiber atmospheric WebGL stage (particles, lighting, orbital halo)
 * with razor-sharp 3D-transformed official AniList <img> posters so images are never blocked
 * by s4.anilist.co's lack of CORS headers for WebGL textures.
 */
export default function PosterCarousel({ animeList = [], activeIndex = 0, onFocusChange }) {
  const total = Math.max(animeList.length, 1);
  const angleStep = (Math.PI * 2) / total;

  const [contextLost, setContextLost] = useState(false);
  const [renderedRot, setRenderedRot] = useState(activeIndex * angleStep);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  const targetRotRef = useRef(activeIndex * angleStep);
  const currentRotRef = useRef(activeIndex * angleStep);
  const pointerRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, lastX: 0, moved: false });
  const lastReportedRef = useRef(activeIndex);

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Smoothly align when parent changes activeIndex (buttons / dots / keyboard)
  useEffect(() => {
    const twoPi = Math.PI * 2;
    const currentNorm = ((targetRotRef.current % twoPi) + twoPi) % twoPi;
    const desiredNorm = ((activeIndex * angleStep) % twoPi + twoPi) % twoPi;
    let delta = desiredNorm - currentNorm;
    if (delta > Math.PI) delta -= twoPi;
    if (delta < -Math.PI) delta += twoPi;
    targetRotRef.current += delta;
    lastReportedRef.current = activeIndex;
  }, [activeIndex, angleStep]);

  // Physics loop for silky damping & inertia
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const smooth = 1 - Math.exp(-dt * (dragRef.current.active ? 14 : 7.5));
      const nextRot =
        currentRotRef.current + (targetRotRef.current - currentRotRef.current) * smooth;

      if (Math.abs(nextRot - currentRotRef.current) > 0.0002) {
        currentRotRef.current = nextRot;
        setRenderedRot(nextRot);

        const rawIdx = Math.round(nextRot / angleStep);
        const wrapped = ((rawIdx % total) + total) % total;
        if (wrapped !== lastReportedRef.current) {
          lastReportedRef.current = wrapped;
          onFocusChange?.(wrapped);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [angleStep, total, onFocusChange]);

  const onPointerDown = (e) => {
    dragRef.current = { active: true, lastX: e.clientX, moved: false };
  };

  const onPointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerRef.current = { x: nx * 2, y: ny * 2 };
    setTilt({ x: -ny * 5, y: nx * 6 });

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    if (Math.abs(dx) > 2) dragRef.current.moved = true;
    dragRef.current.lastX = e.clientX;
    targetRotRef.current -= dx * 0.0055;
  };

  const onPointerUp = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    const snapped = Math.round(targetRotRef.current / angleStep);
    targetRotRef.current = snapped * angleStep;
    const wrapped = ((snapped % total) + total) % total;
    if (wrapped !== lastReportedRef.current) {
      lastReportedRef.current = wrapped;
      onFocusChange?.(wrapped);
    }
  };

  const onPointerLeave = () => {
    setTilt({ x: 0, y: 0 });
    pointerRef.current = { x: 0, y: 0 };
    onPointerUp();
  };

  const onWheel = (e) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      targetRotRef.current += e.deltaX * 0.0024;
    }
  };

  const handleCardClick = (index) => {
    if (dragRef.current.moved) return;
    const twoPi = Math.PI * 2;
    const currentNorm = ((targetRotRef.current % twoPi) + twoPi) % twoPi;
    const desiredNorm = ((index * angleStep) % twoPi + twoPi) % twoPi;
    let delta = desiredNorm - currentNorm;
    if (delta > Math.PI) delta -= twoPi;
    if (delta < -Math.PI) delta += twoPi;
    targetRotRef.current += delta;
    if (index !== lastReportedRef.current) {
      lastReportedRef.current = index;
      onFocusChange?.(index);
    }
  };

  if (!animeList.length) return null;

  const radiusX = viewportWidth < 640 ? 235 : viewportWidth < 1024 ? 360 : 470;
  const radiusZ = viewportWidth < 640 ? 150 : 250;

  return (
    <div
      className="poster-carousel-root"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerLeave}
      onWheel={onWheel}
      role="region"
      aria-label="Interactive 3D anime poster carousel"
    >
      {/* Real Three.js / R3F atmospheric depth & particles */}
      {!contextLost && (
        <div className="poster-carousel-canvas" aria-hidden="true">
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 7], fov: 42 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
            }}
          >
            <AtmosphericBackdrop pointerRef={pointerRef} />
          </Canvas>
        </div>
      )}

      {/* 3D Perspective Poster Arc with crisp official AniList imagery */}
      <div className="poster-carousel-stage">
        <div
          className="poster-carousel-track"
          style={{
            transform: `rotateX(${tilt.x.toFixed(2)}deg) rotateY(${tilt.y.toFixed(2)}deg)`,
          }}
        >
          {animeList.map((anime, index) => {
            const twoPi = Math.PI * 2;
            let angle = index * angleStep - renderedRot;
            angle = ((angle + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
            const absAngle = Math.abs(angle);

            const x = Math.sin(angle) * radiusX;
            const z = Math.cos(angle) * radiusZ - radiusZ * 0.45;
            const focus = Math.max(0, 1 - absAngle / 1.45);
            const scale = 0.68 + focus * 0.36;
            const rotY = -angle * (180 / Math.PI) * 0.46;
            const opacity = Math.max(0.18, Math.pow(Math.max(0, (Math.cos(angle) + 1) / 2), 0.72));
            const dimOpacity = (1 - focus) * 0.56;
            const zIndex = Math.round(focus * 100) + 1;
            const poster = anime.coverImage?.extraLarge || anime.coverImage?.large;
            const isFocused = focus > 0.84;

            return (
              <button
                key={anime.id}
                type="button"
                className={`carousel-poster-card ${isFocused ? 'carousel-poster-card--focused' : ''}`}
                style={{
                  transform: `translate3d(${x.toFixed(1)}px, ${(focus * -10).toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
                  opacity: opacity.toFixed(3),
                  zIndex,
                }}
                onClick={() => handleCardClick(index)}
                aria-label={`Focus ${getAnimeTitle(anime)}`}
                aria-pressed={isFocused}
              >
                {poster ? (
                  <img
                    src={poster}
                    alt={`${getAnimeTitle(anime)} official poster`}
                    loading="eager"
                    draggable={false}
                  />
                ) : null}
                <span className="carousel-poster-sheen" aria-hidden="true" />
                <span
                  className="carousel-poster-dim"
                  style={{ opacity: dimOpacity.toFixed(3) }}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
