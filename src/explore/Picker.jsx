import { useFrame, useThree } from '@react-three/fiber';
import { Raycaster, Vector2 } from 'three';
import { xp } from './store';
import { KIDS } from './config';

const ray = new Raycaster();
const ndc = new Vector2();

function ownerIndex(obj) {
  for (let o = obj; o; o = o.parent) if (o.userData.objIdx !== undefined) return o.userData.objIdx;
  return -1;
}

/**
 * Raycast from the cursor into the real Blender meshes: the doorways of the models nested in the current environment
 * (the main world's four models, or the sub-models inside the interior we are standing in) plus that interior's exhibits.
 */
export function pick(camera) {
  if (!xp.ptr.inside || xp.dragging || (xp.state !== 'idle' && xp.state !== 'inside')) return null;
  ndc.set(xp.ptr.x, xp.ptr.y);
  ray.setFromCamera(ndc, camera);
  const cur = xp.cur();
  const roots = (KIDS[cur] ?? []).filter((i) => xp.roots[i] && xp.interiors[i]).map((i) => xp.roots[i]);
  const ex = cur >= 0 ? xp.interiors[cur]?.exhibits ?? [] : [];
  const a = roots.length ? ray.intersectObjects(roots, true)[0] : null;
  const b = ex.length ? ray.intersectObjects(ex.map((e) => e.mesh), false)[0] : null;
  if (!a && !b) return null;
  if (a && (!b || a.distance < b.distance)) return { kind: 'object', index: ownerIndex(a.object) };
  return { kind: 'exhibit', index: ex.findIndex((e) => e.mesh === b.object) };
}

// Runs every frame (not only on pointer move) so the hover stays correct while the view turns under a still cursor.
export default function Picker() {
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    const hit = pick(camera);
    xp.hover = hit?.kind === 'object' ? hit.index : -1;
    xp.exHover = hit?.kind === 'exhibit' ? hit.index : -1;
  });
  return null;
}
