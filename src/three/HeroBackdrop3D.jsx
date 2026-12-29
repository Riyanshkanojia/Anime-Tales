import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function RadiantSunScene({ accentColor }) {
  const orbRef = useRef();
  const haloRef = useRef();
  const ringRef = useRef();
  const outerRingRef = useRef();
  const orbMatRef = useRef();
  const haloMatRef = useRef();
  const ringMatRef = useRef();
  const lightRef = useRef();

  const pointer = useRef({ x: 0, y: 0 });
  const targetColor = useMemo(() => new THREE.Color(accentColor || '#F2A65A'), [accentColor]);

  useEffect(() => {
    const onMove = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-dt * 3.5);

    if (orbMatRef.current) {
      orbMatRef.current.color.lerp(targetColor, smooth);
    }
    if (haloMatRef.current) {
      haloMatRef.current.color.lerp(targetColor, smooth);
    }
    if (ringMatRef.current) {
      ringMatRef.current.color.lerp(targetColor, smooth);
    }
    if (lightRef.current) {
      lightRef.current.color.lerp(targetColor, smooth);
    }

    // Subtle parallax camera motion
    const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      pointer.current.x * 0.45,
      smooth
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      -pointer.current.y * 0.25 - Math.min(0.8, scrollY * 0.0012),
      smooth
    );
    state.camera.lookAt(0, 0, -2);

    // Position sun orb slightly right of center on desktop for editorial asymmetry
    const isWide = state.size.width >= 900;
    const targetX = isWide ? 2.15 : 0;
    const targetY = isWide ? 0.28 : 0.45;
    if (orbRef.current) {
      orbRef.current.position.x = THREE.MathUtils.lerp(orbRef.current.position.x, targetX, smooth);
      orbRef.current.position.y = THREE.MathUtils.lerp(
        orbRef.current.position.y,
        targetY + Math.sin(t * 0.65) * 0.08,
        smooth
      );
      const pulse = 1 + Math.sin(t * 0.9) * 0.018;
      orbRef.current.scale.setScalar(pulse);
    }

    if (haloRef.current) {
      haloRef.current.position.x = THREE.MathUtils.lerp(haloRef.current.position.x, targetX, smooth);
      haloRef.current.position.y = THREE.MathUtils.lerp(haloRef.current.position.y, targetY, smooth);
    }

    if (ringRef.current) {
      ringRef.current.position.x = THREE.MathUtils.lerp(ringRef.current.position.x, targetX, smooth);
      ringRef.current.position.y = THREE.MathUtils.lerp(ringRef.current.position.y, targetY, smooth);
      ringRef.current.rotation.z += dt * 0.09;
    }

    if (outerRingRef.current) {
      outerRingRef.current.position.x = THREE.MathUtils.lerp(outerRingRef.current.position.x, targetX, smooth);
      outerRingRef.current.position.y = THREE.MathUtils.lerp(outerRingRef.current.position.y, targetY, smooth);
      outerRingRef.current.rotation.z -= dt * 0.04;
    }
  });

  return (
    <>
      <ambientLight intensity={0.45} />
      <pointLight ref={lightRef} position={[2.2, 0.5, 1.5]} intensity={1.8} distance={18} color="#F2A65A" />

      {/* Crisp glowing eclipse / sun disc */}
      <mesh ref={orbRef} position={[2.15, 0.28, -4.5]}>
        <circleGeometry args={[2.55, 96]} />
        <meshBasicMaterial ref={orbMatRef} color="#F2A65A" transparent opacity={0.86} />
      </mesh>

      {/* Soft outer corona glow */}
      <mesh ref={haloRef} position={[2.15, 0.28, -4.7]}>
        <circleGeometry args={[3.45, 96]} />
        <meshBasicMaterial ref={haloMatRef} color="#F2A65A" transparent opacity={0.14} />
      </mesh>

      {/* Minimal precision orbital arcs */}
      <mesh ref={ringRef} position={[2.15, 0.28, -4.2]} rotation={[0.18, -0.14, 0]}>
        <torusGeometry args={[3.05, 0.014, 12, 128]} />
        <meshBasicMaterial ref={ringMatRef} color="#F2A65A" transparent opacity={0.38} />
      </mesh>
      <mesh ref={outerRingRef} position={[2.15, 0.28, -4.4]} rotation={[-0.24, 0.22, 0.3]}>
        <torusGeometry args={[3.72, 0.01, 10, 128]} />
        <meshBasicMaterial color="#F5F3EF" transparent opacity={0.12} />
      </mesh>

      {/* Cinematic floating ember particles */}
      <Sparkles
        count={68}
        scale={[15, 8, 6]}
        size={2.1}
        speed={0.32}
        opacity={0.48}
        color={accentColor || '#F2A65A'}
      />
      <Sparkles
        count={28}
        scale={[14, 7, 5]}
        size={1.2}
        speed={0.18}
        opacity={0.3}
        color="#F5F3EF"
      />
    </>
  );
}

export default function HeroBackdrop3D({ accentColor = '#F2A65A' }) {
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 1,
        pointerEvents: 'none',
      }}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 6.2], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
        }}
      >
        <RadiantSunScene accentColor={accentColor} />
      </Canvas>
    </div>
  );
}
