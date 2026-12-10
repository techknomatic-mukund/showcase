// Mutable state shared between GSAP (writer) and R3F/DOM (readers). Kept outside React on purpose:
// it changes every frame while scrolling and must not trigger re-renders.
export const journey = { u: 0 };
// ui.hover: index of the world under the pointer (-1 none) · ui.dist: camera distance to each world centre
export const ui = { hover: -1, dist: [] };
