import { useContext } from 'react';
import { motion, useTransform } from 'motion/react';
import { TiltContext } from './tiltContext';

// Generated, CSS-only preview used until a real screenshot is supplied via `image`.
// Deliberately abstract (no fake data) so nothing is misrepresented as the real UI.
const Bars = ({ n = 5 }) => (
  <div className="pv-bars">
    {Array.from({ length: n }, (_, i) => <i key={i} style={{ height: `${30 + ((i * 37) % 60)}%` }} />)}
  </div>
);

const layouts = {
  dashboard: (
    <>
      <div className="pv-side" />
      <div className="pv-main">
        <div className="pv-row"><b /><b /><b /></div>
        <Bars n={9} />
        <div className="pv-line" /><div className="pv-line short" />
      </div>
    </>
  ),
  table: (
    <>
      <div className="pv-side" />
      <div className="pv-main">
        <div className="pv-row"><b /><b /></div>
        {Array.from({ length: 5 }, (_, i) => <div key={i} className="pv-line wide" />)}
      </div>
    </>
  ),
  landing: (
    <div className="pv-main full">
      <div className="pv-nav"><i /><i /><i /></div>
      <div className="pv-hero"><div className="pv-line wide" /><div className="pv-line short" /><span className="pv-cta" /></div>
      <div className="pv-row"><b /><b /><b /></div>
    </div>
  ),
  feed: (
    <div className="pv-main full">
      {[0, 1, 2].map((i) => (
        <div key={i} className="pv-post"><span className="pv-avatar" /><div><div className="pv-line short" /><div className="pv-line wide" /></div></div>
      ))}
    </div>
  ),
  mobile: (
    <div className="pv-phone">
      <div className="pv-line short" />
      <div className="pv-key-grid">{Array.from({ length: 12 }, (_, i) => <b key={i} />)}</div>
    </div>
  ),
};

export default function ProjectPreview({ project }) {
  const { sx, sy } = useContext(TiltContext);
  // The stage turns a little more than the card and its layers sit at different depths,
  // so the preview reads as a stack of planes rather than a flat picture.
  const rotateY = useTransform(sx, [-0.5, 0.5], [-7, 7]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [7, -7]);
  const glowX = useTransform(sx, [-0.5, 0.5], [26, -26]);
  const glowY = useTransform(sy, [-0.5, 0.5], [18, -18]);

  if (project.image) {
    return <img className="preview-img" src={project.image} alt={`${project.name} screenshot`} loading="lazy" />;
  }
  return (
    <div className={`preview preview-${project.variant}`} role="img" aria-label={`${project.name} preview`}>
      <motion.div className="pv-stage" style={{ rotateX, rotateY }}>
        <motion.div className="pv-glow" style={{ x: glowX, y: glowY }} />
        <div className="pv-frame">
          <div className="pv-chrome"><i /><i /><i /></div>
          <div className="pv-body">{layouts[project.variant]}</div>
        </div>
        <div className="pv-float pv-float-a"><span /></div>
        <div className="pv-float pv-float-b"><span /></div>
      </motion.div>
    </div>
  );
}
