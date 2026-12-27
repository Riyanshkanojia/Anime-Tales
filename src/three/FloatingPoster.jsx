import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Html, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

function PosterSlab3D({ imageUrl, alt, reducedMotion }) {
  const groupRef = useRef();
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useFrame((_state, delta) => {
    if (!groupRef.current) return;
    if (reducedMotion) {
      groupRef.current.rotation.set(0, 0, 0);
      return;
    }
    const smooth = 1 - Math.exp(-Math.min(delta, 0.05) * 6);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      pointer.current.x * 0.28,
      smooth
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      pointer.current.y * 0.16,
      smooth
    );
  });

  return (
    <Float speed={reducedMotion ? 0 : 1.5} rotationIntensity={0.08} floatIntensity={0.25}>
      <group ref={groupRef}>
        {/* Metallic beveled 3D backing slab */}
        <mesh position={[0, 0, -0.07]}>
          <boxGeometry args={[2.52, 3.66, 0.12]} />
          <meshStandardMaterial
            color="#202430"
            emissive="#F2A65A"
            emissiveIntensity={0.14}
            metalness={0.82}
            roughness={0.25}
          />
        </mesh>
        {/* Accent rim frame */}
        <mesh position={[0, 0, -0.015]}>
          <boxGeometry args={[2.58, 3.72, 0.03]} />
          <meshStandardMaterial
            color="#F2A65A"
            emissive="#F2A65A"
            emissiveIntensity={0.35}
            metalness={0.9}
            roughness={0.18}
          />
        </mesh>
        {/* Crisp official AniList poster inside real 3D WebGL transform */}
        <Html
          transform
          distanceFactor={4.1}
          position={[0, 0, 0.01]}
          style={{
            width: '234px',
            height: '344px',
            borderRadius: '10px',
            overflow: 'hidden',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.72)',
            background: '#191C25',
            pointerEvents: 'none',
          }}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={alt}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : null}
        </Html>
      </group>
    </Float>
  );
}

export default function FloatingPoster({ imageUrl, alt, reducedMotion = false }) {
  const [contextLost, setContextLost] = useState(false);

  if (contextLost || reducedMotion) {
    return (
      <div className="floating-fallback">
        {imageUrl ? <img src={imageUrl} alt={alt} /> : null}
      </div>
    );
  }

  return (
    <div style={{ width: '100%', maxWidth: 295, aspectRatio: '2 / 3' }}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5.4], fov: 44 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
        }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[4, 6, 5]} intensity={1.35} color="#fff2d6" />
        <pointLight position={[-3, -2, 4]} intensity={0.85} color="#F2A65A" />
        <Sparkles count={18} scale={[4, 5, 3]} size={1.5} speed={0.25} opacity={0.4} color="#F2A65A" />
        <PosterSlab3D imageUrl={imageUrl} alt={alt} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
