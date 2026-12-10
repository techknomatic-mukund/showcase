// ---- nested nodes: sub-models live inside a main interior, deep models inside a sub-model's interior.
// `at` is the position on the parent's floor (Blender x,y); the exterior turns to face the parent's spawn point.
const kid = (o) => ({
  exhibits: [], lookUp: 1.6, hit: [0, 2.6, 0, 5.2], interior: 'int_' + o.file, k: 0.3 * o.scale, ...o,
  lights: o.lights.map(([p, c, i]) => [b(...p), c, Math.round(i * 0.42)]),
});
const KIDS_LIST = [
  // ---- inside Aether Gate
  kid({ id: 'prism', file: 'prism', parent: 0, at: [-20, 2], scale: 1.7, start: [0, -7], name: 'Prism Vault', place: 'Geode Heart', tagline: 'A faceted crystal geode that hums at the edge of hearing.',
    stats: [['Facets', '1,024'], ['Resonance', 'Violet'], ['Depth', 'Level 2']], accent: '#c084fc', accent2: '#38bdf8', hull: '#d4c4ff',
    sky: { a: '#0c0220', b: '#7c3aed', c: '#22d3ee' }, fog: { color: '#12063a', density: 0.03 },
    lights: [[[0, 0, 8], '#c084fc', 320], [[0, 5, 3], '#22d3ee', 220], [[-6, -2, 4], '#a78bfa', 170], [[6, -2, 4], '#38bdf8', 170]] }),
  kid({ id: 'well', file: 'well', parent: 0, at: [20, 2], scale: 1.6, start: [0, -7], name: 'Gravity Well', place: 'Orrery Hall', tagline: 'A round hall where rings of light circle a captive sun.',
    stats: [['Rings', '3'], ['Gravity', 'Negotiable'], ['Depth', 'Level 2']], accent: '#fb7185', accent2: '#60a5fa', hull: '#cbd5f5',
    sky: { a: '#1a0610', b: '#be123c', c: '#60a5fa' }, fog: { color: '#1e0912', density: 0.02 },
    lights: [[[0, 4.5, 7], '#fb7185', 420], [[0, -5, 6], '#60a5fa', 230], [[8, 0, 4], '#fda4af', 170], [[-8, 0, 4], '#93c5fd', 170]] }),
  // ---- inside Skyreach Isle
  kid({ id: 'spore', file: 'spore', parent: 1, at: [-13, -3], scale: 1.2, start: [0, -7], name: 'Spore Hollow', place: 'Mushroom Hall', tagline: 'The inside of a giant mushroom, lit by its own spores.',
    stats: [['Caps', '34'], ['Humidity', 'High'], ['Depth', 'Level 2']], accent: '#fb923c', accent2: '#a3e635', hull: '#f0d9b5',
    sky: { a: '#1a0c02', b: '#c2410c', c: '#a3e635' }, fog: { color: '#241006', density: 0.028 },
    lights: [[[0, 0, 7], '#fb923c', 300], [[0, 5, 3], '#a3e635', 220], [[-6, -3, 3], '#fdba74', 150], [[6, -3, 3], '#bef264', 150]] }),
  kid({ id: 'tide', file: 'tide', parent: 1, at: [14, -3], scale: 1.2, start: [0, -8], name: 'Tide Dome', place: 'Moonpool', tagline: 'A glass-pillared hall around a still, glowing pool.',
    stats: [['Depth', 'Unknown'], ['Tide', 'Silent'], ['Level', '2']], accent: '#38bdf8', accent2: '#2dd4bf', hull: '#d0f0f4',
    sky: { a: '#021218', b: '#0369a1', c: '#2dd4bf' }, fog: { color: '#04202a', density: 0.022 },
    lights: [[[0, 4, 5], '#38bdf8', 330], [[0, -6, 5], '#2dd4bf', 200], [[8, 4, 4], '#7dd3fc', 160], [[-8, 4, 4], '#5eead4', 160]] }),
  // ---- inside Wayfarer-7
  kid({ id: 'pod', file: 'pod', parent: 2, at: [-6, -1], scale: 0.7, start: [0, -1], name: 'Escape Pod', place: 'Pod Bay', tagline: 'A cramped emergency pod with bunks and one warm lamp.',
    stats: [['Berths', '6'], ['Life support', 'Pretend'], ['Level', '2']], accent: '#f87171', accent2: '#fbbf24', hull: '#ead2cc',
    sky: { a: '#1a0505', b: '#b91c1c', c: '#fbbf24' }, fog: { color: '#230a0a', density: 0.03 },
    lights: [[[0, 2, 3], '#fca5a5', 70], [[0, 6, 3], '#fbbf24', 60], [[0, 9, 3], '#f87171', 50], [[0, -2, 3], '#fdba74', 40]] }),
  kid({ id: 'hydro', file: 'hydro', parent: 2, at: [6, -1], scale: 0.7, start: [0, -3.5], name: 'Hydroponics Bay', place: 'Grow Deck', tagline: 'Rows of fictional plants under long green grow-lights.',
    stats: [['Beds', '8'], ['Light', 'Green'], ['Level', '2']], accent: '#4ade80', accent2: '#fde047', hull: '#cfe9d4',
    sky: { a: '#021a08', b: '#15803d', c: '#fde047' }, fog: { color: '#05220c', density: 0.02 },
    lights: [[[0, 1, 5], '#86efac', 150], [[0, 5, 5], '#4ade80', 150], [[0, 9, 5], '#bef264', 150], [[0, 13, 5], '#fde047', 120]] }),
  // ---- inside The Obelisk
  kid({ id: 'clock', file: 'clock', parent: 3, at: [-9, -5], scale: 1.1, start: [0, -9], name: 'Clockwork Vault', place: 'Gear Chamber', tagline: 'Brass gears turn without ever keeping the time.',
    stats: [['Gears', '4'], ['Ticks', 'Eternal'], ['Level', '2']], accent: '#fbbf24', accent2: '#fb923c', hull: '#f0dcae',
    sky: { a: '#1a1002', b: '#b45309', c: '#fde68a' }, fog: { color: '#241606', density: 0.018 },
    lights: [[[0, 5, 8], '#fbbf24', 420], [[0, -6, 6], '#fb923c', 230], [[9, 0, 4], '#fde68a', 190], [[-9, 0, 4], '#fdba74', 190]] }),
  kid({ id: 'mirror', file: 'mirror', parent: 3, at: [9, -5], scale: 1.1, start: [0, -7], name: 'Mirror Sanctum', place: 'Hall of Glass', tagline: 'Floating mirrors fold the room into itself.',
    stats: [['Panes', '26'], ['Reflections', 'Many'], ['Level', '2']], accent: '#a5f3fc', accent2: '#f0abfc', hull: '#e6f4fb',
    sky: { a: '#031318', b: '#0e7490', c: '#f0abfc' }, fog: { color: '#0a2028', density: 0.014 },
    lights: [[[0, 0, 10], '#cffafe', 420], [[0, 3, 4], '#a5f3fc', 260], [[-6, -4, 5], '#f0abfc', 190], [[6, -4, 5], '#67e8f9', 190]] }),
  // ---- level 3: inside Prism Vault / Spore Hollow / Escape Pod / Clockwork Vault
  kid({ id: 'shard', file: 'shard', parent: 4, at: [0, 6], scale: 1.0, start: [0, -5.5], name: 'Shard Heart', place: 'The Last Facet', tagline: 'A floating crystal whose inside is brighter than its outside.',
    stats: [['Shards', '22'], ['Glow', 'Pink'], ['Level', '3']], accent: '#f0abfc', accent2: '#67e8f9', hull: '#f3e8ff',
    sky: { a: '#14021c', b: '#c026d3', c: '#67e8f9' }, fog: { color: '#1c062a', density: 0.03 },
    lights: [[[0, 2.5, 5.5], '#f0abfc', 300], [[0, -3, 4], '#67e8f9', 180], [[-4, 2, 3], '#e879f9', 130], [[4, 2, 3], '#a5f3fc', 130]] }),
  kid({ id: 'core', file: 'core', parent: 6, at: [0, 5], scale: 0.9, start: [0, -5], name: 'Glow Core', place: 'Lantern Heart', tagline: 'A glass lantern that is bigger inside than the cave around it.',
    stats: [['Orbit rings', '3'], ['Warmth', 'High'], ['Level', '3']], accent: '#facc15', accent2: '#fb923c', hull: '#fff3c4',
    sky: { a: '#1a1202', b: '#ca8a04', c: '#fb923c' }, fog: { color: '#221806', density: 0.03 },
    lights: [[[0, 3.5, 4.2], '#facc15', 360], [[0, -3, 3], '#fb923c', 160], [[-4, 3, 3], '#fde047', 120], [[4, 3, 3], '#fdba74', 120]] }),
  kid({ id: 'reactor', file: 'reactor', parent: 8, at: [0, 7], scale: 0.5, start: [0, -6.5], name: 'Reactor Core', place: 'Pod Reactor', tagline: 'A tiny reactor tower with a catwalk around it.',
    stats: [['Output', '0 W'], ['Status', 'Humming'], ['Level', '3']], accent: '#22d3ee', accent2: '#f472b6', hull: '#c9dce6',
    sky: { a: '#02141a', b: '#0891b2', c: '#f472b6' }, fog: { color: '#05202a', density: 0.022 },
    lights: [[[0, 3, 7], '#22d3ee', 420], [[0, -4, 5], '#f472b6', 200], [[6, 0, 4], '#67e8f9', 160], [[-6, 0, 4], '#a5f3fc', 160]] }),
  kid({ id: 'time', file: 'time', parent: 10, at: [5.5, 3], scale: 0.9, start: [0, -6], name: 'Time Core', place: 'Hourglass Orrery', tagline: 'Nested rings spin around an hourglass that never empties.',
    stats: [['Rings', '4'], ['Sand', 'Endless'], ['Level', '3']], accent: '#fde68a', accent2: '#c084fc', hull: '#fff1d0',
    sky: { a: '#14100a', b: '#a16207', c: '#c084fc' }, fog: { color: '#1e180c', density: 0.026 },
    lights: [[[0, 3.5, 4.5], '#fde68a', 380], [[0, -4, 4], '#c084fc', 190], [[5, 3, 3], '#fbbf24', 140], [[-5, 3, 3], '#e9d5ff', 140]] }),
];

