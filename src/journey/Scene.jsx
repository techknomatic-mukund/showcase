import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import Asteroids from './Asteroids';
import CameraRig from './CameraRig';
import Lights from './Lights';
import Nebula from './Nebula';
import Planets from './Planets';
import Starfield from './Starfield';
import World from './World';

export default function Scene({ path, small, fine, onSelect }) {
  const [dpr, setDpr] = useState(small ? 1.25 : 1.6);
  const shadows = !small;
  const fov = small ? 70 : 50;
  const avoid = useMemo(() => path.worlds.map((w) => w.centreW), [path]);

  return (
    <Canvas
      className="journey-canvas"
      dpr={dpr}
      shadows={shadows}
      camera={{ fov, near: 0.1, far: 1200, position: [10, 6, 30] }}
      gl={{ antialias: !small, powerPreference: 'high-performance' }}
    >
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(1, d - 0.3))} />
      <color attach="background" args={['#04050d']} />
      <fogExp2 attach="fog" args={['#05060f', 0.0072]} />

      <CameraRig path={path} fine={fine} baseFov={fov} />
      <Lights path={path} shadows={shadows} />

      <Starfield count={small ? 1200 : 3200} length={560} avoid={avoid} />
      <Nebula count={small ? 3 : 7} />
      <Planets count={small ? 1 : 3} />
      <Asteroids path={path} perRock={small ? 8 : 22} />
      {path.worlds.map((w) => <World key={w.id} world={w} shadows={shadows} onSelect={onSelect} />)}

      {!small && (
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.6} luminanceThreshold={1} luminanceSmoothing={0.15} mipmapBlur />
          <Vignette offset={0.25} darkness={0.75} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
