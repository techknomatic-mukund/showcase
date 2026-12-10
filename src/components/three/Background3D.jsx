import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';

// Shared, smoothed pointer (-1..1). Updated by a single window listener, mouse only.
const pointer = { x: 0, y: 0 };

const SHAPES = [
  { kind: 'ico', pos: [-5.0, 1.9, -1.5], s: 0.9, color: '#22d3ee', par: 0.0012 },
  { kind: 'torus', pos: [5.2, 0.6, -2], s: 0.8, color: '#a78bfa', par: 0.002 },
  { kind: 'octa', pos: [-4.7, -2.3, 0], s: 0.7, color: '#f472b6', par: 0.003 },
  { kind: 'orb', pos: [4.9, -2.9, -2], s: 0.85, color: '#38bdf8', par: 0.0016 },
  { kind: 'knot', pos: [-3.4, -4.6, -3.5], s: 0.8, color: '#818cf8', par: 0.0008 },
];

function Geometry({ kind, color, opacity }) {
  const common = { transparent: true, opacity, color };
  switch (kind) {
    case 'ico':
      return (<><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial {...common} wireframe emissive={color} emissiveIntensity={0.6} /></>);
    case 'torus':
      return (<><torusGeometry args={[1, 0.3, 16, 48]} /><meshStandardMaterial {...common} metalness={0.8} roughness={0.25} /></>);
    case 'octa':
      return (<><octahedronGeometry args={[1, 0]} /><meshStandardMaterial {...common} flatShading metalness={0.6} roughness={0.3} /></>);
    case 'knot':
      return (<><torusKnotGeometry args={[0.7, 0.2, 96, 12]} /><meshStandardMaterial {...common} wireframe emissive={color} emissiveIntensity={0.5} /></>);
    default:
      return (<><sphereGeometry args={[1, 32, 32]} /><MeshDistortMaterial {...common} distort={0.35} speed={1.4} roughness={0.2} metalness={0.5} /></>);
  }
}

function Shape({ shape, compact }) {
  const group = useRef();
  const mesh = useRef();
  const { viewport } = useThree();
  const xf = viewport.width / 12;
  const scale = shape.s * Math.min(1, viewport.width / 9);
  const baseX = shape.pos[0] * xf;
  const baseY = shape.pos[1];

  useFrame((_, dt) => {
    mesh.current.rotation.x += dt * 0.25;
    mesh.current.rotation.y += dt * 0.35;
    // scroll parallax + gentle pointer parallax (depth-dependent)
    const depth = 1 + shape.pos[2] * 0.15;
    const ty = baseY + window.scrollY * shape.par;
    group.current.position.y += (ty - group.current.position.y) * 0.08;
    group.current.position.x += (baseX + pointer.x * 0.5 * depth - group.current.position.x) * 0.05;
  });

  return (
    <group ref={group} position={[baseX, baseY, shape.pos[2]]}>
      <Float speed={1.4} rotationIntensity={0.6} floatIntensity={1.2}>
        <mesh ref={mesh} scale={scale}>
          <Geometry kind={shape.kind} color={shape.color} opacity={compact ? 0.4 : 0.55} />
        </mesh>
      </Float>
    </group>
  );
}

function Particles({ count }) {
  const ref = useRef();
  const positions = useMemo(() => {
    let seed = 1337; // deterministic so renders are pure
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      a[i * 3] = (rnd() - 0.5) * 26;
      a[i * 3 + 1] = (rnd() - 0.5) * 16;
      a[i * 3 + 2] = (rnd() - 0.5) * 12 - 2;
    }
    return a;
  }, [count]);

  useFrame((_, dt) => {
    ref.current.rotation.y += dt * 0.012;
    ref.current.position.y = window.scrollY * 0.0006;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.04} color="#9be7ff" transparent opacity={0.65} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
}

function Rig({ children, interactive }) {
  const rig = useRef();
  useFrame(() => {
    if (!interactive) return;
    rig.current.rotation.y += (pointer.x * 0.12 - rig.current.rotation.y) * 0.04;
    rig.current.rotation.x += (-pointer.y * 0.08 - rig.current.rotation.x) * 0.04;
  });
  return <group ref={rig}>{children}</group>;
}

export default function Background3D({ small, fine }) {
  useEffect(() => {
    if (!fine) return undefined;
    const move = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [fine]);

  const shapes = small ? SHAPES.slice(0, 3) : SHAPES;
  return (
    <Canvas
      className="bg-canvas"
      aria-hidden="true"
      dpr={[1, small ? 1.25 : 1.75]}
      camera={{ position: [0, 0, 8], fov: 50 }}
      gl={{ antialias: !small, alpha: true, powerPreference: 'low-power' }}
    >
      <ambientLight intensity={0.55} />
      <pointLight position={[6, 5, 5]} intensity={70} color="#22d3ee" />
      <pointLight position={[-6, -4, 4]} intensity={55} color="#a78bfa" />
      <Rig interactive={fine}>
        <Particles count={small ? 160 : 420} />
        {shapes.map((s) => <Shape key={s.kind} shape={s} compact={small} />)}
      </Rig>
    </Canvas>
  );
}
