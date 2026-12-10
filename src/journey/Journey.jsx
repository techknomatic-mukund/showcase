import { lazy, Suspense, useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Loader } from '@react-three/drei';
import { projects } from '../data/projects';
import { useCapabilities } from '../hooks/useCapabilities';
import { buildPath } from './buildPath';
import { journey } from './journeyState';
import Overlay from './Overlay';

gsap.registerPlugin(ScrollTrigger);
const Scene = lazy(() => import('./Scene'));

const VH_PER_UNIT = 40; // scroll distance per timeline second

export default function Journey({ onExit }) {
  const { small, fine } = useCapabilities();
  const path = useMemo(() => buildPath(projects, { small }), [small]);
  const spacer = useRef(null);
  const timeline = useRef({ tl: null, stops: [], total: 1 });
  const flight = useRef(null);

  useLayoutEffect(() => {
    journey.u = 0;
    const ctx = gsap.context(() => {
      const { idx, u } = path;
      const tl = gsap.timeline({ paused: true });
      const stops = [];
      const go = (k, duration, ease = 'none') => tl.to(journey, { u: u(k), duration, ease });

      go(idx[0].out, 1.6, 'power2.inOut'); // hero -> first world
      path.worlds.forEach((_w, i) => {
        const I = idx[i];
        const s = { out0: tl.duration() };
        go(I.out2, 0.9);                                  // outside dwell: highlight + "Enter" prompt
        s.out1 = tl.duration();
        go(I.entry, 0.8, 'power2.in');                    // fly to the door
        go(I.in, 0.9, 'power2.out');                      // ...and inside
        s.in0 = tl.duration();
        go(I.in2, 1.5);                                   // dwell at the wall screen: project panel
        s.in1 = tl.duration();
        go(I.back, 0.5, 'power1.inOut');                  // back out
        go(I.exit, 0.7, 'power1.inOut');
        go(I.away, 0.7, 'power1.out');
        if (I.transit !== undefined) {
          go(I.transit, 0.9, 'power1.in');                // cruise to the next world
          go(idx[i + 1].out, 0.9, 'power2.out');
        }
        stops.push(s);
      });
      tl.to({}, { duration: 0.3 });

      const total = tl.duration();
      spacer.current.style.height = `${total * VH_PER_UNIT + 100}vh`;
      ScrollTrigger.create({ trigger: spacer.current, start: 'top top', end: 'bottom bottom', scrub: 1.1, animation: tl });
      timeline.current = { tl, stops, total };
    });
    return () => ctx.revert();
  }, [path]);

  // Smoothly scroll the page so the timeline lands on time `t` (this flies the camera there).
  // The user can interrupt at any time by scrolling / touching.
  const scrollToTime = useCallback((t) => {
    const { tl, total } = timeline.current;
    const st = tl?.scrollTrigger;
    if (!st) return;
    const y = st.start + (t / total) * (st.end - st.start);
    const dist = Math.abs(y - window.scrollY) / window.innerHeight;
    const proxy = { y: window.scrollY };
    flight.current?.kill();
    const stop = () => flight.current?.kill();
    ['wheel', 'touchstart', 'keydown'].forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }));
    flight.current = gsap.to(proxy, {
      y, duration: Math.min(3.4, 0.9 + dist * 0.22), ease: 'power2.inOut',
      onUpdate: () => window.scrollTo(0, proxy.y),
      onComplete: () => ['wheel', 'touchstart', 'keydown'].forEach((e) => window.removeEventListener(e, stop)),
    });
  }, []);
  const enter = useCallback((i) => scrollToTime(timeline.current.stops[i].in0 + 0.2), [scrollToTime]);
  const leave = useCallback((i) => scrollToTime(timeline.current.stops[i].in1 + 0.1), [scrollToTime]);

  if (import.meta.env.DEV) window.__journey = { timeline, enter, leave, scrollToTime };

  return (
    <div className="journey">
      <Suspense fallback={null}>
        <Scene path={path} small={small} fine={fine} onSelect={enter} />
      </Suspense>
      <Loader containerStyles={{ background: '#05060f' }} barStyles={{ background: '#22d3ee' }} dataStyles={{ color: '#9aa3c0', fontFamily: 'Inter, sans-serif' }} />
      <Overlay path={path} timeline={timeline} enter={enter} leave={leave} onExit={onExit} />
      <div ref={spacer} className="journey-spacer" aria-hidden="true" />
    </div>
  );
}
