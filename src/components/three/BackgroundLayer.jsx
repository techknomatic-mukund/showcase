import { Component, lazy, Suspense } from 'react';
import { useCapabilities } from '../../hooks/useCapabilities';

const Background3D = lazy(() => import('./Background3D'));

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

// Falls back to the plain CSS glow (Phase 1) when motion is reduced or WebGL is missing/fails.
export default function BackgroundLayer() {
  const { reduced, fine, small } = useCapabilities();
  if (reduced || !hasWebGL()) return null;
  return (
    <Boundary>
      <Suspense fallback={null}>
        <Background3D small={small} fine={fine} />
      </Suspense>
    </Boundary>
  );
}
