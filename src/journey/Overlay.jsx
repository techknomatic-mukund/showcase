import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { projects } from '../data/projects';
import ProjectActions from '../components/ProjectActions';
import TechBadge from '../components/TechBadge';
import { ui } from './journeyState';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => v * v * (3 - 2 * v);
const show = (el, o) => { el.style.opacity = o; el.style.visibility = o < 0.01 ? 'hidden' : 'visible'; el.style.pointerEvents = o > 0.6 ? 'auto' : 'none'; };

// All real DOM (accessible / selectable / clickable). A GSAP ticker fades each element with the camera's
// timeline: a label while you hover outside a world, the project panel once you are inside its room.
export default function Overlay({ path, timeline, enter, leave, onExit }) {
  const panels = useRef([]);
  const labels = useRef([]);
  const hero = useRef(null);
  const last = useRef({ room: -2, near: -2 });
  const [room, setRoom] = useState(-1);
  const [near, setNear] = useState(-1);

  useEffect(() => {
    const tick = () => {
      const { tl, stops } = timeline.current;
      if (!tl) return;
      const t = tl.time();
      if (hero.current) {
        const h = 1 - clamp01((t - 0.15) / 0.7);
        hero.current.style.opacity = h;
        hero.current.style.visibility = h < 0.01 ? 'hidden' : 'visible';
        hero.current.style.transform = `translateY(${(1 - h) * -40}px)`;
      }
      let inRoom = -1, outside = -1, best = 0, bestO = 0;
      stops.forEach((s, i) => {
        const lo = labels.current[i], po = panels.current[i];
        const lab = ease(Math.min(clamp01((t - (s.out0 - 0.15)) / 0.4), clamp01((s.out1 + 0.2 - t) / 0.35)));
        if (lo) { show(lo, lab); lo.style.transform = `translate3d(${(1 - lab) * 30}px, 0, 0)`; }
        if (lab > bestO) { bestO = lab; outside = i; }

        const dir = path.worlds[i].sx < 0 ? 1 : -1; // panel sits opposite the wall screen
        const inn = clamp01((t - (s.in0 - 0.3)) / 0.55);
        const out = i === stops.length - 1 ? 1 : clamp01((s.in1 + 0.25 - t) / 0.4);
        const o = ease(Math.min(inn, out));
        if (po) { show(po, o); po.style.transform = `translate3d(${((1 - inn) * 60 + (1 - out) * -40) * dir}px, 0, 0)`; }
        if (o > best) { best = o; inRoom = i; }
      });
      if (last.current.room !== inRoom) { last.current.room = inRoom; setRoom(inRoom); }
      if (last.current.near !== outside) { last.current.near = outside; setNear(outside); }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [timeline, path]);

  // pointer cursor while hovering a world that can be entered
  useEffect(() => {
    const id = setInterval(() => { document.body.style.cursor = ui.hover >= 0 && last.current.room < 0 ? 'pointer' : ''; }, 100);
    return () => { clearInterval(id); document.body.style.cursor = ''; };
  }, []);

  const active = room >= 0 ? room : near;
  return (
    <div className="overlay">
      <header ref={hero} className="hero">
        <span className="eyebrow">Selected work</span>
        <h1>Projects <span className="grad">Showcase</span></h1>
        <p>Scroll to travel between worlds — enter each one to see the project</p>
        <span className="scroll-hint" aria-hidden="true" />
      </header>

      {projects.map((p, i) => (
        <div key={`l${i}`} ref={(el) => (labels.current[i] = el)} className="world-label" style={{ '--accent': p.accent, visibility: 'hidden', opacity: 0 }}>
          <span className="wl-world">{String(i + 1).padStart(2, '0')} · {path.worlds[i].name}</span>
          <h3>{p.name}</h3>
          <button className="btn btn-primary" onClick={() => enter(i)}>Enter world</button>
          <small>or click the model</small>
        </div>
      ))}

      {projects.map((p, i) => {
        const left = path.worlds[i].sx > 0; // screen on the right -> panel on the left
        return (
          <section key={p.id} ref={(el) => (panels.current[i] = el)}
            className={`panel ${left ? 'panel-left' : 'panel-right'}`}
            style={{ '--accent': p.accent, visibility: 'hidden', opacity: 0 }} aria-label={p.name}>
            <span className="panel-index">{String(i + 1).padStart(2, '0')} <i>/ {String(projects.length).padStart(2, '0')} · {path.worlds[i].name}</i></span>
            <span className="panel-tag">{p.tag}</span>
            <h2>{p.name}</h2>
            <p>{p.description}</p>
            <div className="badges">{p.tech.map((t) => <TechBadge key={t} name={t} />)}</div>
            <ProjectActions liveUrl={p.liveUrl} github={p.github} />
            <div className="panel-nav">
              <button className="btn btn-ghost" onClick={() => leave(i)}>↩ Exit world</button>
              {i < projects.length - 1 && <button className="btn btn-ghost" onClick={() => enter(i + 1)}>Next world →</button>}
            </div>
          </section>
        );
      })}

      <nav className="hud-nav" aria-label="Project worlds">
        {projects.map((p, i) => (
          <button key={p.id} className={i === active ? 'on' : ''} style={{ '--accent': p.accent }}
            onClick={() => enter(i)} aria-label={`Enter ${p.name}`} aria-current={i === active}>
            <span>{p.name.split(' –')[0]}</span>
          </button>
        ))}
      </nav>
      <button className="hud-exit" onClick={onExit}>Classic view</button>
    </div>
  );
}
