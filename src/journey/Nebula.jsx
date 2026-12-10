import { useMemo } from 'react';
import * as THREE from 'three';

const CLOUDS = [
  { p: [-70, 18, -60], s: 150, c: '#22d3ee', o: 0.16 },
  { p: [80, -10, -140], s: 170, c: '#a78bfa', o: 0.18 },
  { p: [-85, 25, -220], s: 160, c: '#f472b6', o: 0.13 },
  { p: [75, 20, -300], s: 190, c: '#38bdf8', o: 0.15 },
  { p: [-60, -25, -340], s: 150, c: '#818cf8', o: 0.15 },
  { p: [10, 40, -400], s: 220, c: '#c084fc', o: 0.14 },
  { p: [40, -10, -560], s: 200, c: '#34d399', o: 0.13 },
];

// Large soft additive sprites: cheap volumetric-looking atmosphere / colour grading of the void.
export default function Nebula({ count = CLOUDS.length }) {
  const map = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return CLOUDS.slice(0, count).map((c, i) => (
    <sprite key={i} position={c.p} scale={[c.s, c.s, 1]}>
      <spriteMaterial map={map} color={c.c} opacity={c.o} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
    </sprite>
  ));
}
