import { CatmullRomCurve3, Matrix4, Euler, Vector3 as V } from 'three';
import { WORLDS } from './worlds';

/**
 * Builds the camera journey. Every world gets the same sequence of control points (in the world's own
 * local space, front = +Z), so "fly to the door, go inside, hang at the screen, back out" is identical for
 * all five models. Two splines (camera position, look-at target) share control-point indices; control point k
 * sits at curve parameter k/(n-1).
 */
export function buildPath(projects, { small }) {
  const cam = [];
  const look = [];
  const add = (c, l) => { cam.push(c); look.push(l); return cam.length - 1; };

  const worlds = WORLDS.map((cfg, i) => {
    const m = new Matrix4().makeRotationFromEuler(new Euler(0, cfg.yaw, 0)).setPosition(...cfg.pos);
    const w = (x, y, z) => new V(x, y, z).applyMatrix4(m);
    return { ...cfg, project: projects[i], accent: projects[i].accent, matrix: m, centreW: w(...cfg.centre), w, index: i };
  });

  add(new V(10, 6, 30), worlds[0].w(...worlds[0].centre));

  const idx = worlds.map(() => ({}));
  worlds.forEach((wd, i) => {
    const { w, centre, outDist, outY, sx } = wd;
    const k = small ? 1.3 : 1;
    const c = w(...centre);
    // desktop: look straight down the door axis so the wall screen sits off-centre (info panel takes the other side)
    const screen = (dx = 0, dy = 0) => w(small ? sx : 0, (small ? 0.7 : 3.3) + dy, -6.2 + dx);
    const inZ = small ? 6.2 : 4.4;
    const I = idx[i];

    I.out = add(w(0, outY, outDist * k), c);
    I.out2 = add(w(0, outY - 0.6, outDist * k - 5), c);
    I.entry = add(w(0, 3.6, 13.5), w(small ? sx * 0.4 : 0, 3.4, -6.2));
    I.in = add(w(0, 3, inZ), screen());
    I.in2 = add(w(0.3, 3.1, inZ - 2.2), screen());
    I.back = add(w(-1.0, 3.6, inZ + 0.3), screen());
    I.exit = add(w(-0.5, 3.9, 13.5), w(small ? sx * 0.3 : 0, 4, -2));
    I.away = add(w(-9, outY + 2, outDist * k * 0.9), c);

    const next = worlds[i + 1];
    if (next) {
      const mid = w(-9, outY + 2, outDist * k * 0.9).lerp(next.w(0, next.outY, next.outDist * k), 0.5);
      mid.x += (next.pos[0] - wd.pos[0]) * 0.1;
      I.transit = add(mid, next.centreW.clone());
    }
  });

  const n = cam.length;
  const camCurve = new CatmullRomCurve3(cam, false, 'centripetal');
  const lookCurve = new CatmullRomCurve3(look, false, 'centripetal');
  return { worlds, idx, n, camCurve, lookCurve, u: (k) => k / (n - 1) };
}
