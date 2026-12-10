import { lazy, Suspense } from 'react';
const Explorer = lazy(() => import('./explore/Explorer'));

function webgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
const ok = webgl();

export default function App() {
  if (!ok) return <p style={{ padding: 40, color: '#dfe5ff', fontFamily: 'system-ui' }}>This 3D experience needs WebGL, which isn't available in this browser.</p>;
  return <Suspense fallback={null}><Explorer /></Suspense>;
}
