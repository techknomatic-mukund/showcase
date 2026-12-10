import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const PLACEMENTS = [
  { pos: [-135, -30, -95], scale: 2.2, tilt: 0.2 },
  { pos: [125, 55, -330], scale: 3.0, tilt: -0.3 },
  { pos: [-95, 35, -600], scale: 2.6, tilt: 0.35 },
];

// Planet + ring come from planet.glb (Blender: displaced icosphere with vertex-colour banding).
export default function Planets({ count = 3 }) {
  const { nodes } = useGLTF('/models/planet.glb');
  const refs = useRef([]);
  useFrame((_, dt) => refs.current.forEach((g) => g && (g.children[0].rotation.y += dt * 0.02)));
  return PLACEMENTS.slice(0, count).map((p, i) => (
    <group key={i} position={p.pos} scale={p.scale} rotation={[p.tilt, 0, p.tilt * 0.6]} ref={(el) => (refs.current[i] = el)}>
      <mesh geometry={nodes.Planet.geometry}>
        <meshStandardMaterial vertexColors roughness={0.9} metalness={0.05} fog={false} />
      </mesh>
      <mesh geometry={nodes.Ring.geometry}>
        <meshStandardMaterial vertexColors transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} fog={false} />
      </mesh>
    </group>
  ));
}
useGLTF.preload('/models/planet.glb');
