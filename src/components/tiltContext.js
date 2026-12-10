import { createContext } from 'react';
import { motionValue } from 'motion/react';

const zero = motionValue(0);
// Smoothed pointer position inside a card, each axis in -0.5..0.5 (shared with the preview layers).
export const TiltContext = createContext({ sx: zero, sy: zero });
