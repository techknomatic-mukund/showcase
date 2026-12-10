import { useEffect, useRef } from 'react';
import { animate, motion, useInView, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'motion/react';
import ProjectActions from './ProjectActions';
import ProjectPreview from './ProjectPreview';
import TechBadge from './TechBadge';
import { TiltContext } from './tiltContext';
import { useCapabilities } from '../hooks/useCapabilities';

const TILT = 10; // max degrees
const SPRING = { stiffness: 160, damping: 20, mass: 0.6 };

export default function ProjectCard({ project, index }) {
  const { name, tag, description, tech, liveUrl, github, accent } = project;
  const { reduced, fine } = useCapabilities();
  const wrapRef = useRef(null);
  const inView = useInView(wrapRef, { margin: '0px 0px -10% 0px' });

  // pointer position inside the card, -0.5..0.5, smoothed by a spring
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, SPRING);
  const sy = useSpring(my, SPRING);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-TILT, TILT]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [TILT, -TILT]);
  const gx = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const gy = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(380px circle at ${gx}% ${gy}%, rgba(255,255,255,0.13), transparent 60%)`;

  const tiltOn = fine && !reduced;

  const onMove = (e) => {
    if (!tiltOn || e.pointerType !== 'mouse') return;
    const r = wrapRef.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => { mx.set(0); my.set(0); };

  // Touch alternative: no hover exists, so the card gently sways on its own while visible.
  useEffect(() => {
    if (fine || reduced || !inView) return undefined;
    const opts = { duration: 5 + index * 0.7, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' };
    const a = animate(mx, [-0.22, 0.22], opts);
    const b = animate(my, [0.14, -0.14], { ...opts, duration: opts.duration * 1.3 });
    return () => { a.stop(); b.stop(); };
  }, [fine, reduced, inView, index, mx, my]);

  return (
    <motion.div
      ref={wrapRef}
      className="card-wrap"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 70, rotateX: -14, scale: 0.96, transformPerspective: 1000 }}
      whileInView={reduced ? { opacity: 1 } : { opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      viewport={{ once: true, margin: '0px 0px -80px 0px' }}
      transition={{ duration: 0.85, delay: (index % 3) * 0.1, ease: [0.2, 0.8, 0.2, 1] }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <TiltContext.Provider value={{ sx, sy }}>
        <motion.article
          className="card"
          style={{ '--accent': accent, rotateX, rotateY, transformPerspective: 1000 }}
          whileHover={tiltOn ? { scale: 1.025, y: -6 } : undefined}
          whileTap={{ scale: 0.985 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        >
          <div className="card-glass">
            <motion.div className="card-glare" style={{ background: glare }} />
          </div>

          <div className="card-media">
            <ProjectPreview project={project} />
          </div>
          <span className="card-tag">{tag}</span>

          <div className="card-body">
            <h3>{name}</h3>
            <p>{description}</p>
            <div className="badges">{tech.map((t) => <TechBadge key={t} name={t} />)}</div>
            <ProjectActions liveUrl={liveUrl} github={github} />
          </div>
        </motion.article>
      </TiltContext.Provider>
    </motion.div>
  );
}
