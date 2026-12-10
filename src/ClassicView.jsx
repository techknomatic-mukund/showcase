import ProjectsShowcase from './components/ProjectsShowcase';
import BackgroundLayer from './components/three/BackgroundLayer';
import { motion, useScroll, useSpring } from 'motion/react';

// Phase 1/2.0 showcase: tilt cards over a light particle background. Used as the fallback experience.
export default function ClassicView({ onEnter }) {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  return (
    <>
      <div className="bg-glow" aria-hidden="true" />
      <div className="bg-grid" aria-hidden="true" />
      <BackgroundLayer />
      <motion.div className="scroll-bar" style={{ scaleX: progress }} aria-hidden="true" />
      <main><ProjectsShowcase /></main>
      {onEnter && <button className="hud-exit hud-enter" onClick={onEnter}>Enter 3D journey</button>}
    </>
  );
}
