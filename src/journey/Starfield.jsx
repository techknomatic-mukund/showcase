import { useMemo } from 'react';

const P = new THREE.Vector3();
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(0.5, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return c; })();
import * as THREE from 'three';

// Stars + dust distributed along the whole corridor so the camera really passes them (parallax = sense of speed).
export default function Starfield({ count, length = 420, avoid = [] }) {
  const { positions, colors } = useMemo(() => {
    let seed = 99;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [new THREE.Color('#9be7ff'), new THREE.Color('#c4b5fd'), new THREE.Color('#ffffff'), new THREE.Color('#f9a8d4')];
    for (let i = 0; i < count; i++) {
      const near = i % 2 === 0;
      const x = (r() - 0.5) * (near ? 150 : 300), y = (r() - 0.5) * (near ? 80 : 170), z = 50 - r() * length;
      // keep stars out of the worlds (they would show up inside the rooms)
      if (avoid.some((a) => a.distanceTo(P.set(x, y, z)) < 32)) { i -= 1; continue; }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      const c = palette[Math.floor(r() * palette.length)];
      col.set([c.r, c.g, c.b], i * 3);
    }
    return { positions: pos, colors: col };
  }, [count, length, avoid]);

  const tex = useMemo(() => new THREE.CanvasTexture(dot), []);
  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.26} map={tex} alphaTest={0.02} vertexColors transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation fog={false} />
    </points>
  );
}
