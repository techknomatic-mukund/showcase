// Fictional demo content + layout for the 360 explorer. Nothing here refers to real projects.
// Blender coordinates (x right, y forward, z up) -> three.js local: [x, z, -y]
const b = (x, y, z) => [x, z, -y];

export const HUB_EYE = [0, 1.7, 0];

const MAIN = [
  {
    id: 'gate', parent: -1, k: 1, start: [0, -14], file: 'portal', interior: 'int_portal',
    name: 'Aether Gate', place: 'Crystal Dimension',
    tagline: 'A placeholder portal that opens into a shard-filled dimension.',
    stats: [['Gate class', 'Demo'], ['Shards', '44'], ['Stability', 'Fictional']],
    hit: [0, 12, 0, 15], pos: [0, -4, -50], scale: 1.1, yawOff: 0.0, tilt: [0.06, 0.04], // tilt: [pitch, roll]
    accent: '#a78bfa', accent2: '#f0abfc',
    sky: { a: '#12031f', b: '#6d28d9', c: '#f472b6' }, fog: { color: '#1a0830', density: 0.012 },
    dolly: 8,
    lights: [[b(0, 14, 7), '#c4b5fd', 700], [b(-14, 0, 8), '#f0abfc', 520], [b(14, 0, 8), '#a78bfa', 520], [b(0, -10, 10), '#818cf8', 420]],
    exhibits: [
      { name: 'Resonance Orb', text: 'A floating demo artifact that hums when you look at it.' },
      { name: 'Amber Shard', text: 'Placeholder crystal. Warm light, zero meaning.' },
      { name: 'Cyan Shard', text: 'Placeholder crystal. Cold light, zero meaning.' },
    ],
  },
  {
    id: 'isle', parent: -1, k: 1, start: [0, -12], file: 'island', interior: 'int_island',
    name: 'Skyreach Isle', place: 'Glowspore Grotto',
    tagline: 'A floating island with a temple door and a glowing cave beneath.',
    stats: [['Altitude', '3,400 m'], ['Spore count', 'Many'], ['Reality', 'Fictional']],
    hit: [0, 5, 0, 17], pos: [46, -2, -6], scale: 1.4, yawOff: -0.45, tilt: [0.04, -0.07],
    accent: '#2dd4bf', accent2: '#fb923c',
    sky: { a: '#021210', b: '#0f766e', c: '#34d399' }, fog: { color: '#041c18', density: 0.014 },
    dolly: 8,
    lights: [[b(0, 6, 3), '#2dd4bf', 520], [b(-9, 6, 5), '#34d399', 360], [b(9, 8, 4), '#fb923c', 320], [b(0, -8, 8), '#5eead4', 300]],
    exhibits: [
      { name: 'Crystal Bloom', text: 'A cluster of demo crystals growing out of nowhere.' },
      { name: 'Ember Seed', text: 'A placeholder seed that glows a little too much.' },
      { name: 'Lone Spire', text: 'A tall rock that is only there for the lighting.' },
    ],
  },
  {
    id: 'ship', parent: -1, k: 1, start: [0, -3.5], file: 'ship', interior: 'int_ship',
    name: 'Wayfarer-7', place: 'Command Bridge',
    tagline: 'A docked starship with an open hangar bay and a quiet bridge.',
    stats: [['Crew', '0 (demo)'], ['Heading', 'Nowhere'], ['Fuel', 'Imaginary']],
    hit: [0, 7, 2, 26], pos: [-40, 6, 36], scale: 0.95, yawOff: 0.5, tilt: [0.02, 0.04],
    accent: '#38bdf8', accent2: '#fb923c',
    sky: { a: '#020617', b: '#1d4ed8', c: '#38bdf8' }, fog: { color: '#020a1c', density: 0.004 },
    dolly: 2.5,
    lights: [[b(0, 2, 6.5), '#7dd3fc', 260], [b(0, 10, 6.5), '#7dd3fc', 260], [b(0, 17, 6), '#fbbf24', 200], [b(0, -3, 6), '#38bdf8', 200]],
    exhibits: [
      { name: 'Star Chart', text: 'A holographic placeholder map of invented constellations.' },
      { name: 'Nav Core', text: 'The "engine" of this fictional ship. Do not touch.' },
      { name: 'Ship Schematic', text: 'A tiny demo hologram of a ship inside a ship.' },
    ],
  },
  {
    id: 'obelisk', parent: -1, k: 1, start: [0, -9], file: 'obelisk', interior: 'int_obelisk',
    name: 'The Obelisk', place: 'Hall of Echoes',
    tagline: 'A mysterious tower with runes, orbiting rings and a hollow heart.',
    stats: [['Height', '60 m'], ['Runes', 'Unreadable'], ['Purpose', 'Atmosphere']],
    hit: [0, 12, 0, 13], pos: [-54, -2, -36], scale: 1.0, yawOff: 0.3, tilt: [0.0, 0.0],
    accent: '#e879f9', accent2: '#fbbf24',
    sky: { a: '#12021a', b: '#a21caf', c: '#fbbf24' }, fog: { color: '#1c0624', density: 0.011 },
    dolly: 6,
    lights: [[b(0, 6, 9), '#f0abfc', 620], [b(0, -6, 6), '#e879f9', 360], [b(0, 0, 22), '#c084fc', 520], [b(0, 6, 32), '#f0abfc', 420]],
    exhibits: [
      { name: 'Echo Core', text: 'A floating demo sphere that repeats whatever you think.' },
      { name: 'Golden Shard', text: 'Placeholder relic. Looks important, is not.' },
      { name: 'Rune Tablet', text: 'Unreadable on purpose. Fictional lorem ipsum, in stone.' },
    ],
  },
];


export const NODES = MAIN;
export const OBJECTS = NODES;
export const MAIN_COUNT = MAIN.length;
export const KIDS = {};      // parent index -> child indices
NODES.forEach((n, i) => { (KIDS[n.parent] ??= []).push(i); });
export const pathNames = (stack) => stack.map((i) => NODES[i].name);

export const SKY_OUTSIDE = { a: '#05030f', b: '#3b1d8f', c: '#0e7490' };
export const FOG_OUTSIDE = { color: '#060510', density: 0.0012 };
