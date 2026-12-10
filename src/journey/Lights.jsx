import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ui } from './journeyState';

const tmp = new THREE.Vector3();
const col = new THREE.Color();
const WHITE = new THREE.Color('#ffffff');
const UP = new THREE.Vector3(2, 5, 0);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Cold ambient + key light, one accent spot that follows the nearest world (exterior key + shadows),
// and one point light that moves into whichever room the camera is entering (interior mood light).
export default function Lights({ path, shadows }) {
  const spot = useRef();
  const room = useRef();
  const fill = useRef();
  const scene = useThree((s) => s.scene);
  const rooms = useRef(path.worlds.map((w) => w.w(0, 4.2, 0)));
  const keys = useRef(path.worlds.map((w) => w.w(0, w.centre[1] + 26, 20)));

  useEffect(() => {
    const targets = [spot.current.target, fill.current.target];
    targets.forEach((t) => scene.add(t));
    return () => targets.forEach((t) => scene.remove(t));
  }, [scene]);

  useFrame(({ camera }, dt) => {
    const k = 1 - Math.exp(-dt * 3);
    let near = 0, nd = Infinity, inside = 0, inIdx = 0;
    path.worlds.forEach((w, i) => {
      const d = ui.dist[i] ?? 1e9;
      if (d < nd) { nd = d; near = i; }
      const ins = 1 - smooth(8, 15, camera.position.distanceTo(rooms.current[i]));
      if (ins > inside) { inside = ins; inIdx = i; }
    });
    const w = path.worlds[near];
    spot.current.position.lerp(keys.current[near], k);
    spot.current.target.position.lerp(w.centreW, k);
    spot.current.color.lerp(col.set(w.accent).lerp(WHITE, 0.55), k); // part white so every hull reads well

    const iw = path.worlds[inIdx];
    tmp.copy(rooms.current[inIdx]);
    room.current.position.lerp(tmp, Math.min(1, k * 3));
    room.current.color.lerp(col.set(iw.accent), k * 2);
    room.current.intensity += (inside * 110 - room.current.intensity) * Math.min(1, dt * 5);

    // soft fill from the camera's side so outside faces never fall into black (fades inside rooms)
    camera.getWorldDirection(tmp);
    fill.current.target.position.copy(camera.position).addScaledVector(tmp, 12);
    fill.current.position.copy(camera.position).add(UP);
    fill.current.intensity = 0.2 + 1.0 * (1 - inside);
  });

  return (
    <>
      <ambientLight intensity={0.65} color="#7f93ff" />
      <directionalLight position={[40, 50, 30]} intensity={1.4} color="#cfe0ff" />
      <directionalLight ref={fill} color="#b9c6ff" intensity={1} />
      <spotLight ref={spot} position={[0, 30, 0]} angle={0.8} penumbra={1} intensity={16000} distance={160} decay={2}
        castShadow={shadows} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} />
      <pointLight ref={room} intensity={0} distance={26} decay={2} />
    </>
  );
}
