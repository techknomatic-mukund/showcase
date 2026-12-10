import { useEffect, useRef, useState } from 'react';
import { Loader } from '@react-three/drei';
import Scene from './Scene';
import { xp } from './store';
import { NODES, KIDS, pathNames } from './config';
import { enterNode as enterObject, exitNode as exitObject } from './transitions';
import { pick } from './Picker';
import { getPose } from './poses';
import { useCapabilities } from '../hooks/useCapabilities';
import './explore.css';

const LOOK = 0.0042;

export default function Explorer() {
  const { reduced, fine, small } = useCapabilities();
  const box = useRef(); const tag = useRef(); const tip = useRef();
  const [snap, setSnap] = useState({ state: 'idle', active: -1, stack: [], ex: -1, sel: -1 });
  const [hintGone, setHintGone] = useState(false);

  useEffect(() => { xp.reduced = reduced; }, [reduced]);

  // ---- input: drag to look, wheel to enter (only over an object), keys, touch tap-to-select
  useEffect(() => {
    const el = box.current;
    let last = null, acc = 0, accAt = 0, accIdx = -1, lastTap = 0;
    const setPtr = (e) => {
      const r = el.getBoundingClientRect();
      xp.ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      xp.ptr.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
      xp.ptr.px = e.clientX - r.left; xp.ptr.py = e.clientY - r.top;
      xp.ptr.inside = true;
    };
    const down = (e) => {
      if (e.target.closest('.ui')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;   // look-around is the LEFT button only
      setPtr(e); xp.dragging = true; xp.moved = 0; last = { x: e.clientX, y: e.clientY };
      xp.vyaw = xp.vpitch = 0; el.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      setPtr(e);
      if (!xp.dragging || !last || xp.state === 'entering' || xp.state === 'exiting') return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y;
      last = { x: e.clientX, y: e.clientY }; xp.moved += Math.abs(dx) + Math.abs(dy);
      xp.yaw += dx * LOOK; xp.pitch += dy * LOOK;
      xp.vyaw = dx * LOOK * 0.8; xp.vpitch = dy * LOOK * 0.8;
      if (xp.moved > 6) setHintGone(true);
    };
    const up = (e) => {
      if (!xp.dragging) return;
      xp.dragging = false; last = null; if (xp.moved > 4) xp.lastDrag = performance.now();
      if (e.pointerType !== 'mouse' && xp.moved < 8) {              // touch: tap an object to enter, double-tap inside to leave
        setPtr(e);
        const now = performance.now();
        const hit = pick(xp.camera);
        if (hit?.kind === 'object') enterObject(hit.index);
        else if (xp.state === 'inside' && now - lastTap < 350 && now - xp.lastEnter > 1200) exitObject();
        lastTap = now;
      }
    };
    const leave = () => { xp.ptr.inside = false; xp.hover = -1; xp.exHover = -1; };
    const wheel = (e) => {
      e.preventDefault();                                   // the page never scrolls; the wheel only drives enter / exit
      const now = performance.now();
      if (xp.dragging || now - xp.lastDrag < 250) { acc = 0; return; }   // a look-around drag can never trigger entry
      if (xp.state !== 'idle' && xp.state !== 'inside') { acc = 0; return; }   // mid-transition: ignore the wheel
      if (e.deltaY > 0) {                                                       // scroll DOWN: enter the model under the cursor (any depth)
        if (now - xp.lastExit < 900 || now - xp.lastEnter < 900) { acc = 0; return; }
        const hit = pick(xp.camera);
        if (!hit || hit.kind !== 'object') { acc = 0; return; }                 // cursor over empty space: nothing happens
        if (hit.index !== accIdx || now - accAt > 350) acc = 0;
        accIdx = hit.index; accAt = now; acc += e.deltaY;
        if (acc >= 30) { acc = 0; setHintGone(true); enterObject(hit.index); }
      } else if (xp.state === 'inside') {                                       // scroll UP: back out to the parent environment
        if (now - xp.lastEnter < 1200) { acc = 0; return; }
        if (now - accAt > 350 || accIdx !== -2) acc = 0;
        accIdx = -2; accAt = now; acc -= e.deltaY;
        if (acc >= 30) { acc = 0; exitObject(); }
      }
    };
    const key = (e) => {
      const s = 0.06;
      if (e.key === 'Escape') exitObject();
      else if (e.key === 'ArrowLeft') xp.vyaw -= s * 0.1;
      else if (e.key === 'ArrowRight') xp.vyaw += s * 0.1;
      else if (e.key === 'ArrowUp') xp.vpitch -= s * 0.07;
      else if (e.key === 'ArrowDown') xp.vpitch += s * 0.07;
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', leave);
    el.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('pointerleave', leave);
      el.removeEventListener('wheel', wheel); window.removeEventListener('keydown', key);
    };
  }, []);

  // ---- per-frame DOM: cursor, flash, hover tag, exhibit tooltip, React state snapshot
  useEffect(() => {
    let raf, prev = '';
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = box.current; if (!el) return;
      el.style.cursor = xp.dragging ? 'grabbing' : (xp.hover >= 0 || xp.exHover >= 0) ? 'pointer' : 'grab';
      const sel = xp.hover >= 0 ? xp.hover : xp.selected;
      if (tag.current) {
        const o = sel >= 0 && (xp.state === 'idle' || xp.state === 'inside') && xp.roots[sel] ? getPose(sel) : null;
        if (o && xp.camera) {
          const p = o.centre.clone().project(xp.camera);
          const ok = p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1;
          tag.current.style.opacity = ok ? '1' : '0';
          tag.current.style.transform = `translate(${((p.x + 1) / 2) * el.clientWidth}px, ${((1 - p.y) / 2) * el.clientHeight}px)`;
          tag.current.dataset.i = sel;
        } else tag.current.style.opacity = '0';
      }
      if (tip.current) {
        tip.current.style.opacity = xp.exHover >= 0 ? '1' : '0';
        tip.current.style.transform = `translate(${(xp.ptr.px ?? 0) + 18}px, ${(xp.ptr.py ?? 0) + 18}px)`;
      }
      const s = `${xp.state}|${xp.active}|${xp.stack.join('.')}|${xp.exHover}|${sel}`;
      if (s !== prev) { prev = s; setSnap({ state: xp.state, active: xp.active, stack: xp.stack.slice(), ex: xp.exHover, sel }); }
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  const sel = snap.sel ?? -1;
  const selCfg = sel >= 0 ? NODES[sel] : null;
  const inside = snap.state === 'inside' && snap.active >= 0;
  const cfg = snap.active >= 0 ? NODES[snap.active] : null;
  const exhibit = inside && snap.ex >= 0 ? cfg.exhibits[snap.ex] : null;
  const touchy = !fine;

  return (
    <div className="xp" ref={box} data-state={snap.state} style={{ '--acc': (cfg ?? selCfg)?.accent ?? '#7dd3fc' }}>
      <Scene small={small} />
      <Loader />

      <div className="tag ui-pass" ref={tag}>
        <span className="ring" />
        {selCfg && <span className="tagtext"><b>{selCfg.name}</b><i>{touchy ? 'Tap to enter' : 'Scroll down to enter'}</i></span>}
      </div>

      <div className="tip ui-pass" ref={tip}>{exhibit && <><b>{exhibit.name}</b><span>{exhibit.text}</span></>}</div>

      <header className="brand ui-pass"><b>Aether Demo</b><span>fictional 360° environment · placeholder content only</span></header>

      {snap.state === 'idle' && (
        <>
          {!hintGone && (
            <div className="hint ui-pass">
              {touchy ? <><b>Drag</b> to look around · <b>tap</b> an object to enter</> : <>Hold <b>left mouse</b> and move to look around · <b>hover</b> an object · <b>scroll down</b> to enter</>}
            </div>
          )}
        </>
      )}

      {inside && (
        <>
          <aside className="panel ui-pass">
            <small>{cfg.name}</small>
            <h2>{cfg.place}</h2>
            <p>{cfg.tagline}</p>
            <dl>{cfg.stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <em>{touchy ? 'Drag to look · double-tap to leave' : 'Hold left mouse to look around'}</em>
          </aside>
          {!touchy && <div className="hint ui-pass" style={{ bottom: 40 }}>{(KIDS[snap.active] ?? []).length ? <><b>Hover</b> a doorway and <b>scroll down</b> to go deeper · </> : null}<b>scroll up</b> to leave through the entrance</div>}
        </>
      )}
    </div>
  );
}
