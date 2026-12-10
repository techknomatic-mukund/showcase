import { Vector3 } from 'three';

// Mutable engine state shared by the DOM handlers, GSAP transitions and R3F frame loops.
// It changes every frame, so it lives outside React on purpose.
export const xp = {
  state: 'idle',     // idle | entering | inside | exiting
  view: 'exterior',  // what is rendered: 'exterior' hub world or an 'interior'
  active: -1,        // index of the object that was entered
  hover: -1,         // exterior object under the pointer (idle only)
  exHover: -1,       // interior exhibit under the pointer
  selected: -1,      // touch: tapped object waiting for "Enter"
  yaw: 0, pitch: 0, vyaw: 0, vpitch: 0,
  dragging: false, moved: 0,
  ptr: { x: 0, y: 0, inside: false },
  base: new Vector3(0, 1.7, 0),   // where the camera stands while looking around
  camPos: new Vector3(), camTarget: new Vector3(), // used while a transition drives the camera
  baseFov: 65, fovBoost: 0, flash: 0, dolly: 0,
  extVisible: true,  // hub + exterior objects drawn
  intShow: -1,       // which interior is drawn (placed in the world at its doorway)
  intPos: new Vector3(), intYaw: 0, lastEnter: 0, lastDrag: 0,
  camera: null,
  objects: [],       // runtime per-object info: { entryPos, normal, centre }
  interiors: [],     // runtime per-interior info: { start, exhibits: [{mesh,name,text}] }
  pickables: [],     // exterior root groups for raycasting
  lastExit: 0,
  reduced: false,
  // ---- nested environments
  stack: [],         // path of entered nodes: [] = main world, [2] = inside node 2, [2, 8] = inside its sub-model 8, ...
  tint: -1,          // whose sky / fog / lights are active (-1 = outside)
  show: [],          // show[i]: node i's interior group is drawn
  place: [],         // place[i]: { pos, yaw } world transform of node i's interior (its Start sits on the doorway)
  home: [],          // home[i]: where the camera stands inside node i (return point when leaving a child)
  roots: [],         // roots[i]: exterior root group of node i
  opened: new Set(), // nodes entered at least once -> their children get loaded
  cur() { return this.stack.length ? this.stack[this.stack.length - 1] : -1; },
};
if (import.meta.env.DEV) window.__xp = xp;
if (import.meta.env.DEV) window.__nodes = () => xp.roots.map((g, i) => g && { i, p: g.userData.entry.getWorldPosition(new (xp.camera.position.constructor)()).toArray() });
