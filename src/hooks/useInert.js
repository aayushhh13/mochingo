import { useEffect } from 'react';

export function useInert(ref, isInert) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.toggleAttribute('inert', Boolean(isInert));
  }, [ref, isInert]);
}
