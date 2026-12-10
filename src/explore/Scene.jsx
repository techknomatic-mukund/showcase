import { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import Rig from './Rig';
import Picker from './Picker';
import Sky from './Sky';
import Lights from './Lights';
import Worlds from './Worlds';

export default function Scene({ small }) {
  const [dpr, setDpr] = useState(small ? 1 : 1.5);
  return (
    <Canvas dpr={dpr} camera={{ fov: 65, near: 0.1, far: 1500, position: [0, 1.7, 0] }} gl={{ antialias: !small, powerPreference: 'high-performance' }}>
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(small ? 1 : 1.5)} />
      <Lights />
      <Rig />
      <Suspense fallback={null}>
        <Sky small={small} stars={small ? 900 : 2200} />
        <Worlds />
      </Suspense>
      <Picker />
      {!small && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.75} />
          <Vignette eskil={false} offset={0.2} darkness={0.55} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
