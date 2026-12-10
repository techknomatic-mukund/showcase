// Scene layout for the five Blender worlds, in the same order as `projects` (src/data/projects.js).
// pos/yaw place each world in the shared universe; the rest describe the camera framing for it.
//   centre : point on the model the camera looks at from outside
//   outDist/outY : outside dwell position (local, in front of the door)
//   sx : x of the wall screen (-3.0 = left of the door axis, so the info panel goes on the right)
//   hit : [radius, centreY] of the invisible hover/click proxy sphere
export const WORLDS = [
  { id: 'goicar', file: 'world_goicar', name: 'Command Tower', pos: [0, 0, -40], yaw: 0.25, centre: [0, 7, 0], outDist: 54, outY: 10, sx: -3.0, hit: [17, 7] },
  { id: 'aries', file: 'world_aries', name: 'Armillary Observatory', pos: [52, 10, -150], yaw: -0.5, centre: [0, 5, 0], outDist: 44, outY: 8, sx: 3.0, hit: [13, 5] },
  { id: 'optimus', file: 'world_optimus', name: 'Prime Tower', pos: [-46, -8, -262], yaw: 0.45, centre: [0, 15, 0], outDist: 66, outY: 13, sx: -3.0, hit: [24, 14] },
  { id: 'twiller', file: 'world_twiller', name: 'Social Orbit', pos: [40, 14, -372], yaw: -0.3, centre: [0, 5, 0], outDist: 66, outY: 9, sx: 3.0, hit: [22, 6] },
  { id: 'bitdyad', file: 'world_bitdyad', name: 'Binary Vault', pos: [-12, -6, -482], yaw: 0.2, centre: [0, 8, 0], outDist: 56, outY: 10, sx: -3.0, hit: [24, 8] },
];
