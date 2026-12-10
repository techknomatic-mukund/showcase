import { useSyncExternalStore } from 'react';

function useMedia(query) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

// reduced: user prefers less motion · fine: real mouse/trackpad (hover) · small: phone-sized viewport
export function useCapabilities() {
  return {
    reduced: useMedia('(prefers-reduced-motion: reduce)'),
    fine: useMedia('(hover: hover) and (pointer: fine)'),
    small: useMedia('(max-width: 767px)'),
  };
}
