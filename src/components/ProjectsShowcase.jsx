import { motion } from 'motion/react';
import ProjectCard from './ProjectCard';
import { projects } from '../data/projects';

const rise = {
  hidden: { opacity: 0, y: 30 },
  show: (i) => ({ opacity: 1, y: 0, transition: { duration: 0.8, delay: i * 0.12, ease: [0.2, 0.8, 0.2, 1] } }),
};

export default function ProjectsShowcase() {
  return (
    <section id="projects" className="showcase">
      <motion.header className="showcase-head" initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }}>
        <motion.span className="eyebrow" variants={rise} custom={0}>Selected work</motion.span>
        <motion.h2 variants={rise} custom={1}>Projects <span className="grad">Showcase</span></motion.h2>
        <motion.p variants={rise} custom={2}>Production portals, a corporate site, a social platform and a published mobile app — built across the full stack.</motion.p>
      </motion.header>
      <div className="grid">
        {projects.map((p, i) => <ProjectCard key={p.id} project={p} index={i} />)}
      </div>
    </section>
  );
}
