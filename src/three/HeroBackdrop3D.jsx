import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';

const SUN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SUN_FRAGMENT = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv - 0.5;
    float dist = length(p);

    // Crisp luminous sun/moon core with smooth atmospheric falloff
    float core = smoothstep(0.32, 0.295, dist);
    float corona = exp(-dist * 5.2) * 0.65;
    float pulse = 0.94 + 0.06 * sin(uTime * 1.15);

    // Vertical cinematic warmth gradient across the disc
    vec3 discColor = mix(uColorB, uColorA, clamp(vUv.y * 1.15, 0.0, 1.0));
    vec3 finalColor = discColor * (core * 0.92 + corona * pulse);
    float alpha = clamp(core * 0.88 + corona * 0.55, 0.0, 1.0);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

function CrimsonOrbStage({ accentA = '#FF4D2D', accentB = '#B8183A' }) {
  const groupRef = useRef();
  const ringRef = useRef();
  const pointer = useRef({ x: 0, y: 0 });

  const uniforms = useMemo(
    () => ({
      uColorA: { value: new THREE.Color(accentA) },
      uColorB: { value: new THREE.Color(accentB) },
      uTime: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const targetA = useMemo(() => new THREE.Color(accentA), [accentA]);
  const targetB = useMemo(() => new THREE.Color(accentB), [accentB]);

  useEffect(() => {
    const onMove = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-dt * 3.8);

    uniforms.uTime.value = state.clock.elapsedTime;
    uniforms.uColorA.value.lerp(targetA, smooth);
    uniforms.uColorB.value.lerp(targetB, smooth);

    if (groupRef.current) {
      const targetX = state.size.width >= 900 ? 1.55 : 0;
      groupRef.current.position.x = THREE.MathUtils.lerp(
        groupRef.current.position.x,
        targetX + pointer.current.x * 0.35,
        smooth
      );
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        0.15 - pointer.current.y * 0.25,
        smooth
      );
    }

    if (ringRef.current) {
      ringRef.current.rotation.z += dt * 0.08;
    }

    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      pointer.current.x * 0.32,
      smooth
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      -pointer.current.y * 0.18,
      smooth
    );
    state.camera.lookAt(0, 0, -2.5);
  });

  return (
    <>
      <ambientLight intensity={0.4} />
      <group ref={groupRef} position={[1.55, 0.15, -3.5]}>
        <mesh>
          <planeGeometry args={[8.4, 8.4]} />
          <shaderMaterial
            vertexShader={SUN_VERTEX}
            fragmentShader={SUN_FRAGMENT}
            uniforms={uniforms}
            transparent
            depthWrite={false}
          />
        </mesh>

        {/* Precision thin eclipse ring */}
        <mesh ref={ringRef} position={[0, 0, 0.25]} rotation={[0.2, -0.15, 0]}>
          <torusGeometry args={[2.9, 0.014, 12, 128]} />
          <meshBasicMaterial color={accentA} transparent opacity={0.34} />
        </mesh>
      </group>

      {/* Atmospheric drifting ember dust */}
      <Sparkles
        count={75}
        scale={[16, 9, 6]}
        size={2.2}
        speed={0.38}
        opacity={0.52}
        color={accentA}
      />
      <Sparkles
        count={32}
        scale={[15, 8, 5]}
        size={1.25}
        speed={0.2}
        opacity={0.34}
        color="#FFF5F0"
      />
    </>
  );
}

export default function HeroBackdrop3D({ accentColor = '#FF4D2D' }) {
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
        camera={{ position: [0, 0, 6], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
        }}
      >
        <CrimsonOrbStage accentA={accentColor || '#FF4D2D'} accentB="#B8183A" />
      </Canvas>
    </div>
  );
}
