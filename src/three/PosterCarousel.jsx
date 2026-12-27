import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Html, Sparkles, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { getAnimeTitle } from '../utils/format';

/**
 * Stylized 3D Anime Guardian / Mecha-Samurai Sculpture
 * Built entirely with real Three.js primitives, PBR metallic materials,
 * emissive energy core, floating katana relic, and pointer-tracking head.
 */
function AnimeGuardianModel({ pointerRef }) {
  const rootRef = useRef();
  const headRef = useRef();
  const haloRef = useRef();
  const bladeRef = useRef();
  const coreMatRef = useRef();

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-dt * 5);

    if (rootRef.current) {
      rootRef.current.position.y = -0.35 + Math.sin(t * 1.15) * 0.11;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        pointerRef.current.x * 0.28,
        smooth
      );
    }

    if (headRef.current) {
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        pointerRef.current.x * 0.42,
        smooth
      );
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        -pointerRef.current.y * 0.22,
        smooth
      );
    }

    if (haloRef.current) {
      haloRef.current.rotation.z += dt * 0.55;
    }

    if (bladeRef.current) {
      bladeRef.current.position.y = 0.2 + Math.sin(t * 1.8) * 0.16;
      bladeRef.current.rotation.z = -0.28 + Math.sin(t * 0.9) * 0.06;
    }

    if (coreMatRef.current) {
      coreMatRef.current.emissiveIntensity = 1.6 + Math.sin(t * 2.8) * 0.55;
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.35, -2.1]} scale={1.12}>
      {/* Spinning divine halo behind the character */}
      <group ref={haloRef} position={[0, 1.55, -0.65]}>
        <mesh>
          <torusGeometry args={[1.18, 0.025, 16, 64]} />
          <meshStandardMaterial
            color="#F2A65A"
            emissive="#F2A65A"
            emissiveIntensity={1.2}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => {
          const a = (n / 8) * Math.PI * 2;
          return (
            <mesh key={n} position={[Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0]}>
              <octahedronGeometry args={[0.06, 0]} />
              <meshStandardMaterial
                color="#F5F3EF"
                emissive="#F2A65A"
                emissiveIntensity={1.4}
              />
            </mesh>
          );
        })}
      </group>

      {/* Head & Anime Crest */}
      <group ref={headRef} position={[0, 1.48, 0]}>
        <mesh>
          <dodecahedronGeometry args={[0.38, 1]} />
          <meshStandardMaterial color="#191c25" metalness={0.75} roughness={0.26} />
        </mesh>
        {/* Glowing Visor Eyes */}
        <mesh position={[0, 0.02, 0.34]}>
          <boxGeometry args={[0.42, 0.075, 0.08]} />
          <meshStandardMaterial
            color="#F2A65A"
            emissive="#F2A65A"
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>
        {/* Swept Horns / Mecha V-Fin */}
        <mesh position={[-0.28, 0.28, 0.14]} rotation={[0.2, 0.15, 0.72]}>
          <coneGeometry args={[0.065, 0.55, 6]} />
          <meshStandardMaterial color="#F2A65A" metalness={0.88} roughness={0.2} />
        </mesh>
        <mesh position={[0.28, 0.28, 0.14]} rotation={[0.2, -0.15, -0.72]}>
          <coneGeometry args={[0.065, 0.55, 6]} />
          <meshStandardMaterial color="#F2A65A" metalness={0.88} roughness={0.2} />
        </mesh>
      </group>

      {/* Armored Torso */}
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.52, 0.32, 1.05, 6]} />
        <meshStandardMaterial color="#141720" metalness={0.78} roughness={0.28} />
      </mesh>
      {/* Glowing Chest Core Reactor */}
      <mesh position={[0, 0.72, 0.41]}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial
          ref={coreMatRef}
          color="#fff1d6"
          emissive="#F2A65A"
          emissiveIntensity={1.8}
          toneMapped={false}
        />
      </mesh>

      {/* Shoulder Pauldrons */}
      <mesh position={[-0.68, 0.92, 0]} rotation={[0, 0, 0.35]}>
        <boxGeometry args={[0.42, 0.28, 0.44]} />
        <meshStandardMaterial color="#1f2330" metalness={0.82} roughness={0.24} />
      </mesh>
      <mesh position={[0.68, 0.92, 0]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[0.42, 0.28, 0.44]} />
        <meshStandardMaterial color="#1f2330" metalness={0.82} roughness={0.24} />
      </mesh>

      {/* Flowing Energy Scarf / Cape Ribbons */}
      <mesh position={[-0.25, 0.22, -0.38]} rotation={[0.35, -0.18, 0.22]}>
        <boxGeometry args={[0.26, 1.45, 0.04]} />
        <meshStandardMaterial
          color="#241c17"
          emissive="#F2A65A"
          emissiveIntensity={0.22}
          roughness={0.6}
        />
      </mesh>
      <mesh position={[0.25, 0.16, -0.4]} rotation={[0.4, 0.15, -0.24]}>
        <boxGeometry args={[0.26, 1.6, 0.04]} />
        <meshStandardMaterial
          color="#1d1824"
          emissive="#A855F7"
          emissiveIntensity={0.25}
          roughness={0.6}
        />
      </mesh>

      {/* Floating Energy Katana Relic */}
      <group ref={bladeRef} position={[1.28, 0.2, 0.25]} rotation={[0, -0.35, -0.28]}>
        <mesh position={[0, 0.75, 0]}>
          <boxGeometry args={[0.06, 1.75, 0.025]} />
          <meshStandardMaterial
            color="#fff6e6"
            emissive="#F2A65A"
            emissiveIntensity={1.5}
            metalness={0.9}
            roughness={0.1}
          />
        </mesh>
        <mesh position={[0, -0.16, 0]}>
          <boxGeometry args={[0.24, 0.05, 0.08]} />
          <meshStandardMaterial color="#F2A65A" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.42, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 0.48, 8]} />
          <meshStandardMaterial color="#191c25" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}

function FloatingRelics() {
  const relics = useMemo(
    () => [
      { pos: [-4.6, 1.8, -2.5], scale: 0.28, color: '#F2A65A' },
      { pos: [4.8, 1.5, -2.8], scale: 0.24, color: '#A855F7' },
      { pos: [-3.9, -1.6, -1.6], scale: 0.2, color: '#22C55E' },
      { pos: [4.1, -1.5, -2.0], scale: 0.22, color: '#F2A65A' },
    ],
    []
  );

  return (
    <>
      {relics.map((r, i) => (
        <Float key={i} speed={1.5 + i * 0.25} rotationIntensity={1.2} floatIntensity={1.1}>
          <mesh position={r.pos} scale={r.scale}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color="#191c25"
              emissive={r.color}
              emissiveIntensity={1.1}
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
        </Float>
      ))}
    </>
  );
}

function PosterMonolith({ anime, index, total, rotRef, activeIndex, onSelect }) {
  const groupRef = useRef();
  const angleStep = (Math.PI * 2) / Math.max(total, 1);
  const poster = anime.coverImage?.extraLarge || anime.coverImage?.large;
  const title = getAnimeTitle(anime);
  const isFocused = index === activeIndex;

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const twoPi = Math.PI * 2;
    let angle = index * angleStep - rotRef.current;
    angle = ((angle + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
    const absAngle = Math.abs(angle);

    const radiusX = 4.45;
    const radiusZ = 2.65;
    const targetX = Math.sin(angle) * radiusX;
    const targetZ = Math.cos(angle) * radiusZ - 1.1;
    const focus = Math.max(0, 1 - absAngle / 1.45);
    const targetY = focus * 0.22 - 0.15 + Math.sin(state.clock.elapsedTime * 0.9 + index) * 0.05;
    const targetScale = 0.62 + focus * 0.34;
    const targetRotY = -angle * 0.56;

    const smooth = 1 - Math.exp(-Math.min(delta, 0.05) * 9);
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, smooth);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, smooth);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, smooth);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, smooth);
    const s = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, smooth);
    groupRef.current.scale.set(s, s, s);
  });

  return (
    <group ref={groupRef}>
      {/* Real 3D beveled metallic monolith frame */}
      <mesh position={[0, 0, -0.05]}>
        <boxGeometry args={[2.06, 2.98, 0.09]} />
        <meshStandardMaterial
          color={isFocused ? '#F2A65A' : '#242836'}
          emissive={isFocused ? '#F2A65A' : '#000000'}
          emissiveIntensity={isFocused ? 0.38 : 0}
          metalness={0.78}
          roughness={0.28}
        />
      </mesh>

      {/* Crisp official AniList poster rendered inside 3D WebGL transform space (zero CORS errors) */}
      <Html
        transform
        occlude={false}
        distanceFactor={4.1}
        position={[0, 0, 0.01]}
        style={{
          width: '190px',
          height: '282px',
          borderRadius: '10px',
          overflow: 'hidden',
          border: isFocused ? '2px solid rgba(242,166,90,0.85)' : '1px solid rgba(255,255,255,0.18)',
          boxShadow: isFocused
            ? '0 24px 60px rgba(0,0,0,0.85), 0 0 32px rgba(242,166,90,0.28)'
            : '0 18px 40px rgba(0,0,0,0.72)',
          pointerEvents: 'auto',
          cursor: 'pointer',
          background: '#191C25',
          opacity: isFocused ? 1 : 0.78,
          transition: 'opacity 220ms ease, border-color 220ms ease',
        }}
      >
        <button
          type="button"
          onClick={() => onSelect(index)}
          aria-label={`Focus ${title}`}
          style={{
            width: '100%',
            height: '100%',
            padding: 0,
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            display: 'block',
          }}
        >
          {poster ? (
            <img
              src={poster}
              alt={`${title} poster`}
              draggable={false}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : null}
        </button>
      </Html>
    </group>
  );
}

function HeroRig({ animeList, activeIndex, onFocusChange, pointerRef }) {
  const total = Math.max(animeList.length, 1);
  const angleStep = (Math.PI * 2) / total;
  const targetRotRef = useRef(activeIndex * angleStep);
  const currentRotRef = useRef(activeIndex * angleStep);
  const lastReportedRef = useRef(activeIndex);
  const rigRef = useRef();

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

  useEffect(() => {
    const onDelta = (e) => {
      targetRotRef.current += e.detail.delta;
    };
    const onEnd = () => {
      const snapped = Math.round(targetRotRef.current / angleStep);
      targetRotRef.current = snapped * angleStep;
    };
    window.addEventListener('at-hero-delta', onDelta);
    window.addEventListener('at-hero-end', onEnd);
    return () => {
      window.removeEventListener('at-hero-delta', onDelta);
      window.removeEventListener('at-hero-end', onEnd);
    };
  }, [angleStep]);

  useFrame(({ camera, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-dt * 6.5);
    currentRotRef.current = THREE.MathUtils.lerp(currentRotRef.current, targetRotRef.current, smooth);

    // Subtle cinematic camera parallax
    const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const scrollOffset = Math.min(1.4, scrollY * 0.0022);
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointerRef.current.x * 0.65, 1 - Math.exp(-dt * 3));
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.35 - pointerRef.current.y * 0.25 + scrollOffset, 1 - Math.exp(-dt * 3));
    camera.lookAt(0, 0.1, -0.8);

    if (rigRef.current) {
      const fit = size.width < 640 ? 0.62 : size.width < 1024 ? 0.8 : 0.96;
      rigRef.current.scale.setScalar(fit);
    }

    const rawIdx = Math.round(currentRotRef.current / angleStep);
    const wrapped = ((rawIdx % total) + total) % total;
    if (wrapped !== lastReportedRef.current) {
      lastReportedRef.current = wrapped;
      onFocusChange?.(wrapped);
    }
  });

  const handleSelect = (idx) => {
    const twoPi = Math.PI * 2;
    const currentNorm = ((targetRotRef.current % twoPi) + twoPi) % twoPi;
    const desiredNorm = ((idx * angleStep) % twoPi + twoPi) % twoPi;
    let delta = desiredNorm - currentNorm;
    if (delta > Math.PI) delta -= twoPi;
    if (delta < -Math.PI) delta += twoPi;
    targetRotRef.current += delta;
    if (idx !== lastReportedRef.current) {
      lastReportedRef.current = idx;
      onFocusChange?.(idx);
    }
  };

  return (
    <group ref={rigRef}>
      <AnimeGuardianModel pointerRef={pointerRef} />
      <FloatingRelics />
      {animeList.map((anime, idx) => (
        <PosterMonolith
          key={anime.id}
          anime={anime}
          index={idx}
          total={total}
          rotRef={currentRotRef}
          activeIndex={activeIndex}
          onSelect={handleSelect}
        />
      ))}
    </group>
  );
}

export default function PosterCarousel({ animeList = [], activeIndex = 0, onFocusChange }) {
  const dragRef = useRef({ active: false, lastX: 0 });
  const pointerRef = useRef({ x: 0, y: 0 });
  const [contextLost, setContextLost] = useState(false);

  const onPointerDown = (e) => {
    dragRef.current = { active: true, lastX: e.clientX };
  };

  const onPointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
      y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
    };
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
    window.dispatchEvent(new CustomEvent('at-hero-delta', { detail: { delta: -dx * 0.0054 } }));
  };

  const onPointerUp = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    window.dispatchEvent(new CustomEvent('at-hero-end'));
  };

  if (contextLost || !animeList.length) return null;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        cursor: 'grab',
        touchAction: 'pan-y',
        position: 'relative',
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.35, 7.6], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
        }}
      >
        <ambientLight intensity={0.72} />
        <directionalLight position={[5, 7, 6]} intensity={1.45} color="#fff2d6" />
        <directionalLight position={[-6, 2, -2]} intensity={0.75} color="#a855f7" />
        <pointLight position={[0, 1.5, 4]} intensity={1.3} distance={14} color="#F2A65A" />

        <Sparkles
          count={48}
          scale={[14, 6, 8]}
          size={1.9}
          speed={0.28}
          opacity={0.42}
          color="#F2A65A"
        />

        <HeroRig
          animeList={animeList}
          activeIndex={activeIndex}
          onFocusChange={onFocusChange}
          pointerRef={pointerRef}
        />

        <ContactShadows
          position={[0, -2.05, -0.5]}
          opacity={0.42}
          scale={14}
          blur={2.4}
          far={4.5}
          color="#000000"
        />
      </Canvas>
    </div>
  );
}
