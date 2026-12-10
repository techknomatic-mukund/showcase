import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { journey } from './journeyState';

const P = new THREE.Vector3(), L = new THREE.Vector3(), R = new THREE.Vector3(), UP = new THREE.Vector3();

// Reads the GSAP-driven curve parameter every frame and flies the camera along the spline.
export default function CameraRig({ path, fine, baseFov }) {
  const look = useRef(new THREE.Vector3());
  const ptr = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const prevU = useRef(0);
  const fov = useRef(baseFov);
  const first = useRef(true);

  useEffect(() => {
    if (!fine) return undefined;
    const move = (e) => { ptr.current.x = e.clientX / innerWidth * 2 - 1; ptr.current.y = e.clientY / innerHeight * 2 - 1; };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, [fine]);

  useFrame(({ camera }, dt) => {
    const u = THREE.MathUtils.clamp(journey.u, 0, 1);
    path.camCurve.getPoint(u, P);
    path.lookCurve.getPoint(u, L);

    if (first.current) { look.current.copy(L); first.current = false; }
    const k = 1 - Math.exp(-dt * 7);
    look.current.lerp(L, k);

    // gentle cursor parallax (mouse only; touch devices skip it)
    const p = ptr.current;
    p.sx += (p.x - p.sx) * 0.05; p.sy += (p.y - p.sy) * 0.05;
    camera.position.copy(P);
    if (fine) {
      R.setFromMatrixColumn(camera.matrixWorld, 0); UP.set(0, 1, 0);
      camera.position.addScaledVector(R, p.sx * 0.7).addScaledVector(UP, -p.sy * 0.4);
    }
    camera.lookAt(look.current);

    // speed -> slight FOV kick: forward travel feels faster than it is
    const speed = Math.abs(u - prevU.current) / Math.max(dt, 1e-3);
    prevU.current = u;
    const target = baseFov + Math.min(speed * 26 * (path.n / 22), 12);
    fov.current += (target - fov.current) * (1 - Math.exp(-dt * 4));
    if (Math.abs(camera.fov - fov.current) > 0.01) { camera.fov = fov.current; camera.updateProjectionMatrix(); }
  });
  return null;
}
