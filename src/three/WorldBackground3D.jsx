import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles, Float } from '@react-three/drei';
import * as THREE from 'three';

function CrystalField({ routeAccent }) {
  const groupRef = useRef();
  const pointer = useRef({ x: 0, y: 0 });
  const scrollRatio = useRef(0);

  const shards = useMemo(
    () => [
      { pos: [-7.2, 2.8, -6.5], scale: 0.42, rot: [0.4, 0.2, 0.6], speed: 0.45 },
      { pos: [7.6, 1.9, -7.2], scale: 0.52, rot: [0.1, 0.9, 0.3], speed: 0.35 },
      { pos: [-5.8, -3.4, -5.8], scale: 0.34, rot: [0.8, 0.4, 0.1], speed: 0.55 },
      { pos: [6.4, -2.9, -6.2], scale: 0.46, rot: [0.3, 0.6, 0.9], speed: 0.4 },
      { pos: [0.4, 4.6, -9.0], scale: 0.68, rot: [0.2, 0.5, 0.4], speed: 0.25 },
      { pos: [-2.6, -4.5, -8.5], scale: 0.38, rot: [0.6, 0.1, 0.7], speed: 0.5 },
    ],
    []
  );

  useEffect(() => {
    const onMove = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollRatio.current = Math.min(1, window.scrollY / maxScroll);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-dt * 3.5);
    const targetX = pointer.current.x * 0.55;
    const targetY = -pointer.current.y * 0.35 + scrollRatio.current * 1.4;
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, smooth);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, smooth);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      pointer.current.x * 0.09 + Math.sin(state.clock.elapsedTime * 0.15) * 0.04,
      smooth
    );
  });

  return (
    <group ref={groupRef}>
      {shards.map((shard, idx) => (
        <Float
          key={idx}
          speed={1.2 + shard.speed}
          rotationIntensity={0.8}
          floatIntensity={0.9}
        >
          <mesh position={shard.pos} rotation={shard.rot} scale={shard.scale}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color="#191c25"
              emissive={routeAccent}
              emissiveIntensity={0.32}
              metalness={0.88}
              roughness={0.22}
              transparent
              opacity={0.72}
            />
          </mesh>
        </Float>
      ))}

      {/* Giant distant architectural orbital rings */}
      <mesh position={[0, 0.2, -11.5]} rotation={[0.45, 0.18, 0.25]}>
        <torusGeometry args={[8.2, 0.025, 12, 120]} />
        <meshBasicMaterial color={routeAccent} transparent opacity={0.14} />
      </mesh>
      <mesh position={[0, -0.8, -13]} rotation={[-0.35, -0.25, 0.1]}>
        <torusGeometry args={[11.4, 0.018, 10, 120]} />
        <meshBasicMaterial color="#F5F3EF" transparent opacity={0.07} />
      </mesh>
    </group>
  );
}

export default function WorldBackground3D({ routePath = '/' }) {
  const [contextLost, setContextLost] = useState(false);

  const routeAccent = useMemo(() => {
    if (routePath.startsWith('/anime/')) return '#A855F7';
    if (routePath.startsWith('/browse')) return '#F2A65A';
    if (routePath.startsWith('/my-list')) return '#22C55E';
    return '#F2A65A';
  }, [routePath]);

  if (contextLost) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        opacity: 0.85,
      }}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 8], fov: 46 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
        }}
      >
        <ambientLight intensity={0.45} />
        <directionalLight position={[6, 8, 6]} intensity={1.1} color="#fff3dc" />
        <pointLight position={[-6, -4, 4]} intensity={0.85} distance={18} color={routeAccent} />
        <pointLight position={[5, 3, 2]} intensity={0.55} distance={16} color="#6b78ff" />

        <CrystalField routeAccent={routeAccent} />

        <Sparkles
          count={55}
          scale={[22, 12, 10]}
          size={1.6}
          speed={0.22}
          opacity={0.32}
          color={routeAccent}
        />
      </Canvas>
    </div>
  );
}
