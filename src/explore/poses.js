import { Vector3 as V } from 'three';
import { xp } from './store';
import { NODES } from './config';

/** Door pose of node i in WORLD space, computed on demand (a child's exterior moves with its parent's interior). */
export function getPose(i) {
  const g = xp.roots[i];
  g.updateWorldMatrix(true, false);
  const entryPos = g.userData.entry.getWorldPosition(new V());
  const normal = new V(0, 0, 1).transformDirection(g.matrixWorld).normalize();
  const centre = entryPos.clone(); centre.y += (NODES[i].lookUp ?? NODES[i].hit[1]) * g.scale.x;   // aim at the middle of the doorway
  return { entryPos, normal, centre };
}
