import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { makePreviewTexture } from './previewTexture';
import { ui } from './journeyState';

const SCREEN_ASPECT = 8 / 5;

// A real screenshot, "cover"-fitted onto the 8x5 wall screen (tall pages show their top).
function ImageScreen({ url }) {
  const base = useTexture(url);
  const tex = useMemo(() => {
    const t = base.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const a = base.image.width / base.image.height;
    if (a > SCREEN_ASPECT) { t.repeat.set(SCREEN_ASPECT / a, 1); t.offset.set((1 - SCREEN_ASPECT / a) / 2, 0); }
    else { t.repeat.set(1, a / SCREEN_ASPECT); t.offset.set(0, 1 - a / SCREEN_ASPECT); }
    t.needsUpdate = true;
    return t;
  }, [base]);
  return <meshBasicMaterial map={tex} color="#dfe3f5" toneMapped={false} />;
}
function GeneratedScreen({ project }) {
  const tex = useMemo(() => makePreviewTexture(project), [project]);
  return <meshBasicMaterial map={tex} color="#dfe3f5" toneMapped={false} />;
}

/**
 * One enterable world (a Blender GLB). Hover/approach highlight the emissive trim, click enters the world.
 * The project screenshot hangs on the interior wall at the model's `ScreenAnchor` empty.
 */
export default function World({ world, shadows, onSelect }) {
  const { nodes } = useGLTF(`/models/${world.file}.glb`);
  const root = useRef();
  const spin = useRef();
  const orbit = useRef();
  const hot = useRef(0);
  const { accent, project } = world;

  const mats = useMemo(() => {
    const hull = nodes.Hull.material.clone();
    hull.metalness = 0.55; hull.roughness = 0.5; hull.color.set('#8f98bd');
    hull.emissive.set('#1b2750'); hull.emissiveMap = hull.map; hull.emissiveIntensity = 0.28; // keeps silhouettes readable in the dark
    const hull2 = nodes.Hull2.material.clone();
    hull2.metalness = 0.5; hull2.roughness = 0.45; hull2.emissive.set('#26305a'); hull2.emissiveIntensity = 0.25;
    const acc = new THREE.MeshStandardMaterial({ color: '#050507', emissive: accent, emissiveIntensity: 2.3, toneMapped: false });
    return { hull, hull2, acc };
  }, [nodes, accent]);

  useFrame(({ camera, clock }, dt) => {
    const d = camera.position.distanceTo(world.centreW);
    ui.dist[world.index] = d;
    const outside = d > 20;
    const target = (ui.hover === world.index && outside ? 1 : 0) + (outside ? Math.max(0, 1 - d / 110) * 0.6 : 0);
    hot.current += (target - hot.current) * (1 - Math.exp(-dt * 6));
    mats.acc.emissiveIntensity = 2.1 + hot.current * 3.2 + Math.sin(clock.elapsedTime * 2 + world.index) * 0.15;
    if (spin.current) spin.current.rotation.z = clock.elapsedTime * 0.18;
    if (orbit.current) orbit.current.rotation.y = clock.elapsedTime * 0.07;
    root.current.scale.setScalar(1 + hot.current * 0.012);
  });

  const anchor = nodes.ScreenAnchor;
  const mesh = (key, mat, extra = {}) => nodes[key] && <mesh geometry={nodes[key].geometry} material={mat} {...extra} />;

  useEffect(() => () => { mats.hull.dispose(); mats.hull2.dispose(); mats.acc.dispose(); }, [mats]);

  return (
    <group position={world.pos} rotation={[0, world.yaw, 0]}>
      <group ref={root}>
        {mesh('Hull', mats.hull, { castShadow: shadows, receiveShadow: shadows })}
        {mesh('Hull2', mats.hull2, { castShadow: shadows, receiveShadow: shadows })}
        {mesh('Accent', mats.acc)}
        {nodes.Spin && <group position={nodes.Spin.position} ref={spin}><mesh geometry={nodes.Spin.geometry} material={mats.acc} /></group>}
        {nodes.Orbit && <group position={nodes.Orbit.position} ref={orbit}><mesh geometry={nodes.Orbit.geometry} material={mats.acc} /></group>}

        <group position={anchor.position} quaternion={anchor.quaternion}>
          <mesh position={[0, 0, -0.05]}>
            <planeGeometry args={[8, 5]} />
            {project.image ? <ImageScreen url={project.image} /> : <GeneratedScreen project={project} />}
          </mesh>
        </group>

        {/* invisible proxy: cheap hover/click target for the whole world */}
        <mesh
          position={[0, world.hit[1], 0]}
          onPointerOver={(e) => { e.stopPropagation(); ui.hover = world.index; }}
          onPointerOut={() => { if (ui.hover === world.index) ui.hover = -1; }}
          onClick={(e) => { e.stopPropagation(); onSelect(world.index); }}
        >
          <sphereGeometry args={[world.hit[0], 12, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
