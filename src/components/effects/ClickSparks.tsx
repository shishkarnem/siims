import { type CSSProperties, useEffect, useState } from 'react';

interface SparkBurst {
  id: number;
  x: number;
  y: number;
}

const SPARK_ANGLES = [0, 32, 68, 102, 138, 174, 210, 246, 282, 318];

/**
 * Lightweight golden spark burst overlay on click/tap across the landing page.
 * Pure CSS compositor transforms, pointer-events-none, respects prefers-reduced-motion.
 */
export function ClickSparks() {
  const [bursts, setBursts] = useState<SparkBurst[]>([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    let seq = 1;
    const timers: number[] = [];

    const onPointerDown = (e: PointerEvent) => {
      const id = seq++;
      setBursts((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      const t = window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 720);
      timers.push(t);
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  if (bursts.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[70] overflow-hidden" aria-hidden="true">
      {bursts.map((burst) => (
        <div
          key={burst.id}
          className="absolute"
          style={{ left: `${burst.x}px`, top: `${burst.y}px` }}
        >
          {/* Soft golden ripple ring */}
          <span className="gold-spark-ring absolute -left-5 -top-5 w-10 h-10 rounded-full border border-amber-200/80" />

          {/* Radiating diamond golden sparks */}
          {SPARK_ANGLES.map((deg, idx) => {
            const dist = 30 + (idx % 3) * 18;
            const size = idx % 2 === 0 ? 7 : 5;
            return (
              <span
                key={deg}
                className="gold-spark-piece absolute block"
                style={
                  {
                    width: `${size}px`,
                    height: `${size}px`,
                    left: `${-size / 2}px`,
                    top: `${-size / 2}px`,
                    '--spark-angle': `${deg}deg`,
                    '--spark-dist': `${dist}px`,
                  } as CSSProperties
                }
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
