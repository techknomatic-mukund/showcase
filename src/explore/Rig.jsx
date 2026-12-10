import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import { xp } from './store';

const LIMIT = 1.45;

// The camera is either looking around from a fixed standpoint (idle / inside) or being driven by a GSAP transition.
export default function Rig() {
  useFrame(({ camera, clock }) => {
    xp.camera = camera;
    if (xp.state === 'entering' || xp.state === 'exiting') {
      camera.position.copy(xp.camPos);
      camera.lookAt(xp.camTarget);
    } else {
      if (!xp.dragging) {
        xp.yaw += xp.vyaw; xp.pitch += xp.vpitch;
        xp.vyaw *= 0.93; xp.vpitch *= 0.93;
      }
      xp.pitch = MathUtils.clamp(xp.pitch, -LIMIT, LIMIT);
      const t = clock.elapsedTime;
      camera.position.copy(xp.base);
      // forward dolly right after entering an interior (along the heading, whatever it is)
      camera.position.x -= Math.sin(xp.yaw) * xp.dolly;
      camera.position.z -= Math.cos(xp.yaw) * xp.dolly;
      camera.position.y += Math.sin(t * 0.7) * 0.03; // tiny breathing sway
      camera.rotation.set(xp.pitch, xp.yaw, 0, 'YXZ');
    }
    const fov = xp.baseFov + xp.fovBoost;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  });
  return null;
}
