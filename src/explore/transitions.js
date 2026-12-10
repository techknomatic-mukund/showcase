import gsap from 'gsap';
import { CatmullRomCurve3, Vector3 as V, MathUtils } from 'three';
import { xp } from './store';
import { NODES, HUB_EYE } from './config';
import { getPose } from './poses';

const sstep = (a, b, x) => MathUtils.smootherstep(x, a, b);
const UP = new V(0, 1, 0);
const fwd = (cam) => cam.getWorldDirection(new V());

/**
 * Scroll DOWN over a model: the camera physically travels to its doorway and through it.
 * Works at any depth: the model is a child of whatever environment the camera is in (the main world or an interior).
 * Its interior is placed in the world at that doorway (its spawn point == the camera's end point), so the camera just keeps moving.
 */
export function enterNode(i) {
  const cur = xp.cur();
  if (xp.state === 'entering' || xp.state === 'exiting' || NODES[i].parent !== cur || !xp.roots[i] || !xp.interiors[i]) return;
  const k = NODES[i].k, pose = getPose(i), cam = xp.camera;
  xp.state = 'entering'; xp.hover = -1; xp.exHover = -1; xp.opened.add(i);   // opening it starts loading its own children

  const start = cam.position.clone();
  const startLook = start.clone().addScaledVector(fwd(cam), 60 * k + 8);
  const A = pose.entryPos.clone().addScaledVector(pose.normal, 40 * k);
  const B = pose.entryPos.clone().addScaledVector(pose.normal, 13 * k);
  const E = pose.entryPos.clone().addScaledVector(pose.normal, -3 * k);        // end point: just inside the doorway
  const mid = start.clone().lerp(A, 0.5); mid.y += start.distanceTo(A) * 0.1;
  const curve = new CatmullRomCurve3([start, mid, A, B, E], false, 'centripetal');
  const doorLook = E.clone().addScaledVector(pose.normal, -25 * k);
  const yaw = Math.atan2(pose.normal.x, pose.normal.z);                         // heading that looks straight through the door
  xp.place[i] = { yaw, pos: xp.interiors[i].start.clone().applyAxisAngle(UP, yaw).multiplyScalar(-1).add(E) };
  const dist = start.distanceTo(A);
  const tmp = new V(), p = { t: 0 };
  let revealed = false;

  gsap.timeline()
    .to(p, {
      t: 1, duration: xp.reduced ? 1.6 : MathUtils.clamp(2.2 + dist * 0.045, 2.4, 4.2), ease: 'power2.inOut',
      onUpdate() {
        curve.getPoint(p.t, xp.camPos);
        tmp.copy(startLook).lerp(pose.centre, sstep(0, 0.4, p.t)).lerp(doorLook, sstep(0.55, 0.95, p.t));
        xp.camTarget.copy(tmp);
        if (!revealed && p.t > 0.7) { revealed = true; xp.show[i] = true; xp.tint = i; }   // light / sky / fog start shifting as we reach the door
      },
      onComplete() {
        if (cur < 0) xp.extVisible = false; else xp.show[cur] = false;          // the parent environment is now behind us
        xp.stack.push(i); xp.active = i; xp.home[i] = E.clone();
        xp.base.copy(E); xp.yaw = yaw; xp.pitch = 0; xp.vyaw = xp.vpitch = 0;
        xp.state = 'inside'; xp.lastEnter = performance.now();
        // arrival glide: keep moving forward into the interior and settle
        xp.dolly = 0;
        const d = NODES[i].dolly ?? 0;
        if (d && !xp.reduced) gsap.to(xp, { dolly: d, duration: 2.6, ease: 'power2.out', overwrite: true });
      },
    })
    .to(xp, { fovBoost: xp.reduced ? 0 : 22, duration: 1.2, ease: 'power2.in' }, 0.8)
    .to(xp, { fovBoost: 0, duration: 1.6, ease: 'power3.out' }, '>');
}

/** Scroll UP: back out through the doorway into the parent environment (or the main world) and glide to where we stood. */
export function exitNode() {
  if (xp.state !== 'inside' || !xp.stack.length) return;
  const i = xp.cur(), parent = NODES[i].parent, k = NODES[i].k, pose = getPose(i), cam = xp.camera;
  xp.state = 'exiting'; xp.exHover = -1;
  gsap.killTweensOf(xp, 'dolly');
  xp.dolly = 0;                                  // cam.position (captured below) already includes the glide offset
  if (parent < 0) xp.extVisible = true; else xp.show[parent] = true;           // the parent is behind the doorway again
  const start = cam.position.clone();
  const startLook = start.clone().addScaledVector(fwd(cam), 30 * k + 4);
  const home = parent < 0 ? new V(...HUB_EYE) : xp.home[parent].clone();
  const A = pose.entryPos.clone().addScaledVector(pose.normal, 42 * k);
  const mid = A.clone().lerp(home, 0.5); mid.y += 6 * k;
  const curve = new CatmullRomCurve3([start, pose.entryPos.clone().addScaledVector(pose.normal, 8 * k), A, mid, home], false, 'centripetal');
  const faceDir = pose.centre.clone().sub(home);
  const p = { t: 0 }, tmp = new V();
  let out = false;

  gsap.timeline()
    .to(p, {
      t: 1, duration: xp.reduced ? 1.4 : MathUtils.clamp(2.0 + start.distanceTo(home) * 0.05, 2.4, 4.0), ease: 'power2.inOut',
      onUpdate() {
        curve.getPoint(p.t, xp.camPos);
        tmp.copy(startLook).lerp(pose.centre, sstep(0.1, 0.5, p.t)).lerp(home.clone().add(faceDir), sstep(0.62, 1, p.t));
        xp.camTarget.copy(tmp);
        if (!out && xp.camPos.clone().sub(pose.entryPos).dot(pose.normal) > 2 * k) { out = true; xp.show[i] = false; xp.tint = parent; }
      },
      onComplete() {
        const d = faceDir.clone().normalize();
        xp.base.copy(home); xp.yaw = Math.atan2(-d.x, -d.z); xp.pitch = Math.asin(MathUtils.clamp(d.y, -1, 1)); xp.vyaw = xp.vpitch = 0;
        xp.stack.pop(); xp.active = parent;
        xp.state = xp.stack.length ? 'inside' : 'idle'; xp.lastExit = performance.now();
      },
    })
    .to(xp, { fovBoost: xp.reduced ? 0 : 12, duration: 1.0, ease: 'power2.in' }, 0.2)
    .to(xp, { fovBoost: 0, duration: 1.6, ease: 'power3.out' }, '>');
}
