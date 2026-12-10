import { Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { NODES, KIDS, MAIN_COUNT } from './config';
import { xp } from './store';

// Only the hub and the four main models are loaded up front; nested models load when their parent is first entered.
['hub', ...NODES.slice(0, MAIN_COUNT).flatMap((o) => [o.file, o.interior])].forEach((f) => useGLTF.preload(`/models/${f}.glb`));

// Swirling energy membrane for the portal (replaces the plain emissive disc exported from Blender).
const memVert = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const memFrag = `
varying vec3 vP; uniform vec3 uC; uniform vec3 uCol; uniform vec3 uCol2; uniform float uT; uniform float uH;
void main(){
  vec2 d = vP.xy - uC.xy; float r = length(d) / 9.5; float a = atan(d.y, d.x);
  float s = sin(a * 5.0 + r * 14.0 - uT * 1.6) * 0.5 + 0.5;
  float s2 = sin(a * 3.0 - r * 8.0 + uT * 1.1) * 0.5 + 0.5;
  float v = s * 0.6 + s2 * 0.4;
  vec3 c = mix(uCol, uCol2, v) * (1.3 + uH * 1.4) * (0.5 + 0.9 * smoothstep(1.0, 0.0, r));
  gl_FragColor = vec4(c, (0.5 + 0.4 * v + uH * 0.15) * smoothstep(1.02, 0.85, r));
}`;

function prepare(scene, cfg, { exterior }) {
  const clone = scene.clone(true);
  const accent = new THREE.Color(cfg.accent), accent2 = new THREE.Color(cfg.accent2);
  const mats = { accent: [], hull: [], crystal: [], swirl: null };
  const seen = new Map();
  const own = (m) => { if (!seen.has(m)) seen.set(m, m.clone()); return seen.get(m); };
  clone.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = true;
    const isExhibit = o.name.startsWith('Exhibit_');
    let m = isExhibit ? o.material.clone() : own(o.material);
    o.material = m;
    if (o.name === 'Membrane') {
      o.geometry.computeBoundingBox();
      const c = new THREE.Vector3(); o.geometry.boundingBox.getCenter(c);
      const sm = new THREE.ShaderMaterial({
        vertexShader: memVert, fragmentShader: memFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
        uniforms: { uC: { value: c }, uCol: { value: accent.clone() }, uCol2: { value: accent2.clone() }, uT: { value: 0 }, uH: { value: 0 } },
      });
      o.material = sm; mats.swirl = sm; return;
    }
    const n = m.name;
    if (cfg.hull && (n === 'Hull' || n === 'Hull2')) m.color.set(cfg.hull);
    if (n === 'Accent' || n === 'Accent2') {
      m.color.set('#050508'); m.emissive.copy(n === 'Accent' ? accent : accent2); m.userData.base = 2.4; m.emissiveIntensity = 2.4;
      mats.accent.push(m);
    } else if (n === 'Crystal') {
      const ce = cfg.parent >= 0 ? 0.75 : 1.6; m.emissive.copy(accent2); m.emissiveIntensity = ce; m.userData.base = ce; mats.crystal.push(m);
    } else if (n === 'Hull' || n === 'Hull2' || n === 'Rock' || n === 'Material') {
      m.userData.tint = accent.clone().multiplyScalar(exterior ? 0.09 : 0.12);
      m.emissive.copy(m.userData.tint);
      mats.hull.push(m);
    }
  });
  return { clone, mats };
}

function animateNodes(clone, dt, spinAxis) {
  const spin = clone.getObjectByName('Spin'), orbit = clone.getObjectByName('Orbit');
  if (spin) spin.rotation[spinAxis] += dt * 0.18;
  if (orbit) { orbit.rotation.y += dt * 0.22; }
}

function Exterior({ cfg, i }) {
  const { scene } = useGLTF(`/models/${cfg.file}.glb`);
  const root = useRef();
  const main = cfg.parent < 0;
  const { clone, mats } = useMemo(() => prepare(scene, cfg, { exterior: true }), [scene, cfg]);
  const h = useRef(0);

  useLayoutEffect(() => {
    const g = root.current;
    if (main) {                                   // placed around the hub, turned to face it
      const yaw = Math.atan2(-cfg.pos[0], -cfg.pos[2]) + cfg.yawOff;
      g.position.set(...cfg.pos); g.scale.setScalar(cfg.scale);
      g.rotation.set(cfg.tilt[0], yaw, cfg.tilt[1], 'YXZ');
    } else {                                      // placed on its parent's floor, turned to face the parent's spawn point
      const [x, y] = cfg.at, [sx, sy] = NODES[cfg.parent].start;
      g.position.set(x, 0, -y); g.scale.setScalar(cfg.scale);
      g.rotation.set(0, Math.atan2(sx - x, y - sy), 0);
    }
    g.userData.objIdx = i;
    g.userData.entry = clone.getObjectByName('Entry');
    xp.roots[i] = g;
    return () => { xp.roots[i] = null; };
  }, [cfg, clone, i, main]);

  useFrame(({ clock }, dt) => {
    const g = root.current;
    if (main) { g.visible = xp.extVisible; if (!g.visible) return; }
    const want = xp.hover === i ? 1 : 0;
    h.current += (want - h.current) * (1 - Math.exp(-dt * 8));
    const k = h.current;
    for (const m of mats.accent) m.emissiveIntensity = m.userData.base * (1 + k * 1.3);
    for (const m of mats.crystal) m.emissiveIntensity = m.userData.base * (1 + k);
    for (const m of mats.hull) m.emissive.copy(m.userData.tint).multiplyScalar(1 + k * 5);
    if (mats.swirl) { mats.swirl.uniforms.uT.value = clock.elapsedTime; mats.swirl.uniforms.uH.value = k; }
    animateNodes(clone, dt, 'z');
  });
  const [hx, hy, hz, hr] = cfg.hit;
  return (
    <group ref={root}>
      <primitive object={clone} />
      {/* invisible pick volume: hollow doorways would otherwise let the ray slip through */}
      <mesh position={[hx, hy, hz]}><sphereGeometry args={[hr, 12, 8]} /><meshBasicMaterial visible={false} /></mesh>
    </group>
  );
}

function Interior({ cfg, i, mounted }) {
  const { scene } = useGLTF(`/models/${cfg.interior}.glb`);
  const root = useRef();
  const { clone, mats } = useMemo(() => prepare(scene, cfg, { exterior: false }), [scene, cfg]);
  const ex = useRef([]);

  useLayoutEffect(() => {
    clone.updateMatrixWorld(true);
    const start = clone.getObjectByName('Start').getWorldPosition(new THREE.Vector3());
    const exhibits = cfg.exhibits.map((_, k) => {
      const mesh = clone.getObjectByName(`Exhibit_${k}`);
      mesh.userData.s0 = mesh.scale.x;
      return { mesh, ...cfg.exhibits[k], h: 0 };
    });
    ex.current = exhibits;
    xp.interiors[i] = { start, exhibits };
  }, [clone, cfg, i]);

  useFrame(({ clock }, dt) => {
    const g = root.current;
    g.visible = !!xp.show[i];
    if (!g.visible) return;
    const pl = xp.place[i]; g.position.copy(pl.pos); g.rotation.y = pl.yaw;
    ex.current.forEach((e, k) => {
      const want = xp.exHover === k ? 1 : 0;
      e.h += (want - e.h) * (1 - Math.exp(-dt * 9));
      e.mesh.material.emissiveIntensity = 2.4 * (1 + e.h * 1.6);
      e.mesh.scale.setScalar(e.mesh.userData.s0 * (1 + e.h * 0.16));
      e.mesh.position.y += Math.sin(clock.elapsedTime * 1.2 + k * 2) * 0.0015;
    });
    animateNodes(clone, dt, 'y');
    if (mats.swirl) mats.swirl.uniforms.uT.value = clock.elapsedTime;
  });
  return (
    <group ref={root} visible={false} userData={{ interior: true }}>
      <primitive object={clone} />
      {/* the doorways of the models nested inside this one; they ride along with this interior */}
      {(KIDS[i] ?? []).filter((c) => mounted.has(c)).map((c) => <Suspense key={c} fallback={null}><Exterior cfg={NODES[c]} i={c} /></Suspense>)}
    </group>
  );
}

function Hub() {
  const { scene } = useGLTF('/models/hub.glb');
  const root = useRef();
  const { clone } = useMemo(() => prepare(scene, { accent: '#7dd3fc', accent2: '#c4b5fd' }, { exterior: true }), [scene]);
  useFrame(() => { root.current.visible = xp.extVisible; });
  return <group ref={root}><primitive object={clone} /></group>;
}

// Interiors are hidden until you walk into them, so their shaders / textures / geometry would otherwise be compiled and uploaded
// in the middle of the enter transition (a long stall = black screen). Draw each newly loaded interior once, right after it loads.
function Prewarm() {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene), camera = useThree((s) => s.camera);
  const seen = useRef(0), wait = useRef(0);
  useFrame(() => {
    if (xp.state !== 'idle' && xp.state !== 'inside') return;
    const groups = [];
    scene.traverse((o) => { if (o.userData.interior) groups.push(o); });
    if (groups.length !== seen.current) { seen.current = groups.length; wait.current = 3; return; }   // let new ones settle a few frames
    if (wait.current <= 0) return;
    if (--wait.current > 0) return;
    const prev = groups.map((g) => g.visible);
    groups.forEach((g) => { g.visible = true; });
    try { gl.render(scene, camera); } catch { /* warm-up only */ }
    groups.forEach((g, n) => { g.visible = prev[n]; });
  });
  return null;
}

export default function Worlds() {
  const [mounted, setMounted] = useState(() => new Set(Array.from({ length: MAIN_COUNT }, (_, i) => i)));
  const key = useRef('');
  // lazy loading: a node's children mount only once the node has been entered
  useFrame(() => {
    const want = [...Array(MAIN_COUNT).keys()];
    NODES.forEach((n, i) => { if (n.parent >= 0 && xp.opened.has(n.parent)) want.push(i); });
    const k = want.join();
    if (k !== key.current) { key.current = k; setMounted(new Set(want)); }
  });
  return (
    <>
      <Prewarm />
      <Suspense fallback={null}><Hub /></Suspense>
      {NODES.slice(0, MAIN_COUNT).map((cfg, i) => <Suspense key={cfg.id} fallback={null}><Exterior cfg={cfg} i={i} /></Suspense>)}
      {NODES.map((cfg, i) => mounted.has(i) && <Suspense key={cfg.id} fallback={null}><Interior cfg={cfg} i={i} mounted={mounted} /></Suspense>)}
    </>
  );
}
