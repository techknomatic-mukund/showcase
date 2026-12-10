import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NODES, SKY_OUTSIDE } from './config';
import { xp } from './store';

const vert = 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const frag = `
varying vec3 vDir; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform float uTime;
float h(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < OCT; i++){ s += a * n(p); p *= 2.03; a *= 0.5; } return s; }
void main(){
  vec3 d = normalize(vDir); float t = uTime * 0.012;
  float f = fbm(d * 2.4 + vec3(t, 0.0, -t));
  float g = fbm(d * 5.0 + vec3(0.0, -t, 0.0) + f * 1.5);
  vec3 col = uA + uB * smoothstep(0.38, 0.85, f) * (0.35 + g) + uC * smoothstep(0.6, 0.95, g) * 0.55;
  col += uB * 0.18 * exp(-abs(d.y) * 6.0);          // soft horizon glow
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const dotTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'); const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, '#fff'); r.addColorStop(0.45, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
})();

const targets = NODES.map((o) => ({ a: new THREE.Color(o.sky.a), b: new THREE.Color(o.sky.b), c: new THREE.Color(o.sky.c) }));
const outside = { a: new THREE.Color(SKY_OUTSIDE.a), b: new THREE.Color(SKY_OUTSIDE.b), c: new THREE.Color(SKY_OUTSIDE.c) };

// 360° skydome (procedural nebula) + a star shell. Both follow the camera, so they read as infinitely far.
export default function Sky({ small, stars }) {
  const dome = useRef(); const shell = useRef();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, defines: { OCT: small ? 3 : 5 },
    uniforms: { uA: { value: outside.a.clone() }, uB: { value: outside.b.clone() }, uC: { value: outside.c.clone() }, uTime: { value: 0 } },
    vertexShader: vert, fragmentShader: frag,
  }), [small]);
  const positions = useMemo(() => {
    let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const a = new Float32Array(stars * 3);
    for (let i = 0; i < stars; i++) {
      const u = r() * 2 - 1, t = r() * Math.PI * 2, q = Math.sqrt(1 - u * u);
      a.set([q * Math.cos(t) * 450, u * 450, q * Math.sin(t) * 450], i * 3);
    }
    return a;
  }, [stars]);

  useFrame(({ camera, clock }, dt) => {
    dome.current.position.copy(camera.position);
    shell.current.position.copy(camera.position);
    const tgt = xp.tint >= 0 ? targets[xp.tint] : outside;
    const k = 1 - Math.exp(-dt * 2.2);
    mat.uniforms.uA.value.lerp(tgt.a, k); mat.uniforms.uB.value.lerp(tgt.b, k); mat.uniforms.uC.value.lerp(tgt.c, k);
    mat.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <>
      <mesh ref={dome} material={mat} renderOrder={-2} frustumCulled={false}><sphereGeometry args={[480, 48, 32]} /></mesh>
      <points ref={shell} renderOrder={-1} frustumCulled={false}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
        <pointsMaterial map={dotTex} size={2.2} sizeAttenuation={false} color="#dbe6ff" transparent opacity={0.9} depthWrite={false} fog={false} alphaTest={0.02} />
      </points>
    </>
  );
}
