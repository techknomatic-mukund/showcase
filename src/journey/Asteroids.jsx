import { useLayoutEffect, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// Instanced rocks (rocks.glb) scattered either side of the flight path, never on it.
export default function Asteroids({ path, perRock }) {
  const { nodes } = useGLTF('/models/rocks.glb');
  const refs = [useRef(), useRef(), useRef()];

  useLayoutEffect(() => {
    const route = path.camCurve.getPoints(260);
    let seed = 2024;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    refs.forEach((ref) => {
      let placed = 0;
      for (let tries = 0; placed < perRock && tries < perRock * 40; tries++) {
        p.set((r() - 0.5) * 230, (r() - 0.5) * 90, 40 - r() * 580);
        // keep the flight path and every world clear
        if (route.some((c) => c.distanceTo(p) < 26) || path.worlds.some((w) => w.centreW.distanceTo(p) < 42)) continue;
        e.set(r() * 6, r() * 6, r() * 6); q.setFromEuler(e);
        const k = 0.5 + r() * r() * 4.5;
        s.set(k, k, k);
        m.compose(p, q, s);
        ref.current.setMatrixAt(placed++, m);
      }
      ref.current.count = placed; // never draw unplaced (identity) instances
      ref.current.instanceMatrix.needsUpdate = true;
    });
  }, [path, perRock]);

  return ['Rock_0', 'Rock_1', 'Rock_2'].map((n, i) => (
    <instancedMesh key={n} ref={refs[i]} args={[nodes[n].geometry, undefined, perRock]} frustumCulled={false}>
      <meshStandardMaterial color="#2a2d45" roughness={0.75} metalness={0.3} flatShading />
    </instancedMesh>
  ));
}
useGLTF.preload('/models/rocks.glb');
