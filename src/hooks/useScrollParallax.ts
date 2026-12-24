import { useEffect, useState, type RefObject } from 'react';

interface ScrollParallaxState {
  /** Normalized progress through the target container [0..1] */
  progress: number;
  /** Subtle normalized pointer X [-1..1] */
  pointerX: number;
  /** Subtle normalized pointer Y [-1..1] */
  pointerY: number;
  /** Respects OS reduced-motion preference */
  reducedMotion: boolean;
}

export function useScrollParallax(containerRef: RefObject<HTMLElement | null>): ScrollParallaxState {
  const [state, setState] = useState<ScrollParallaxState>({
    progress: 0,
    pointerX: 0,
    pointerY: 0,
    reducedMotion: false,
  });

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduced = media.matches;

    let rafId = 0;
    let pointerX = 0;
    let pointerY = 0;

    const compute = () => {
      rafId = 0;
      const el = containerRef.current;
      let progress = 0;
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        progress = Math.min(1, Math.max(0, -rect.top / scrollable));
      }
      setState({
        progress,
        pointerX: reduced ? 0 : pointerX,
        pointerY: reduced ? 0 : pointerY,
        reducedMotion: reduced,
      });
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(compute);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reduced || e.pointerType !== 'mouse') return;
      pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      schedule();
    };

    compute();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [containerRef]);

  return state;
}

export function useGlobalPointerParallax(): { x: number; y: number; scrollY: number; reducedMotion: boolean } {
  const [state, setState] = useState({ x: 0, y: 0, scrollY: 0, reducedMotion: false });

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setState((prev) => ({ ...prev, reducedMotion: true }));
      return;
    }

    let rafId = 0;
    let x = 0;
    let y = 0;

    const flush = () => {
      rafId = 0;
      setState({ x, y, scrollY: window.scrollY || 0, reducedMotion: false });
    };
    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(flush);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      schedule();
    };

    flush();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return state;
}
