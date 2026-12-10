import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NODES, FOG_OUTSIDE } from './config';
import { xp } from './store';

const fogOut = new THREE.Color(FOG_OUTSIDE.color);
const fogCols = NODES.map((o) => new THREE.Color(o.fog.color));
const lc = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

// Exterior: key + fill + hemisphere. Interior: four point lights taken from the active object's config.
export default function Lights() {
  const amb = useRef(); const key = useRef(); const hemi = useRef(); const pts = useRef([]); const fog = useRef();
  useFrame(({ scene }, dt) => {
    const inside = xp.tint >= 0;
    const cfg = inside ? NODES[xp.tint] : null;
    const k = 1 - Math.exp(-dt * 3);
    amb.current.intensity += ((inside ? 0.35 : 0.5) - amb.current.intensity) * k;
    key.current.intensity += ((inside ? 0 : 2.4) - key.current.intensity) * k;
    hemi.current.intensity += ((inside ? 0.25 : 0.7) - hemi.current.intensity) * k;
    pts.current.forEach((p, n) => {
      const L = cfg?.lights[n];
      if (L) { p.position.set(...L[0]).applyAxisAngle(UP, xp.place[xp.tint].yaw).add(xp.place[xp.tint].pos); lc.set(L[1]); p.color.lerp(lc, 0.2); }
      p.intensity += ((L ? L[2] : 0) - p.intensity) * k;
    });
    const f = scene.fog;
    if (f) {
      f.color.lerp(inside ? fogCols[xp.tint] : fogOut, 1 - Math.exp(-dt * 2));
      f.density += ((inside ? cfg.fog.density : 0.0012) - f.density) * k;
    }
  });
  return (
    <>
      <fogExp2 attach="fog" args={[FOG_OUTSIDE.color, FOG_OUTSIDE.density]} />
      <ambientLight ref={amb} intensity={0.5} color="#b8c4ff" />
      <hemisphereLight ref={hemi} intensity={0.7} color="#9db4ff" groundColor="#2a1450" />
      <directionalLight ref={key} position={[-60, 90, 40]} intensity={2.4} color="#dfe6ff" />
      {[0, 1, 2, 3].map((n) => <pointLight key={n} ref={(r) => (pts.current[n] = r)} intensity={0} distance={0} decay={2} />)}
    </>
  );
}
