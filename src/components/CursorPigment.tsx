import { useEffect, useRef } from 'react';

export function CursorPigment() {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    let targetX = window.innerWidth * 0.62;
    let targetY = window.innerHeight * 0.28;
    let curX = targetX;
    let curY = targetY;
    let trailX = targetX;
    let trailY = targetY;
    let targetOpacity = 0.65;
    let curOpacity = 0.65;
    let rafId = 0;

    const handlePointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      targetOpacity = 1;
    };

    const handlePointerLeave = () => {
      targetOpacity = 0.45;
    };

    const tick = () => {
      curX += (targetX - curX) * 0.1;
      curY += (targetY - curY) * 0.1;
      trailX += (curX - trailX) * 0.045;
      trailY += (curY - trailY) * 0.045;
      curOpacity += (targetOpacity - curOpacity) * 0.06;

      // Map cursor position across viewport to a rich, painterly hue shift
      const nx = curX / Math.max(1, window.innerWidth);
      const ny = curY / Math.max(1, window.innerHeight);
      const primaryHue = Math.round(18 + nx * 210 + ny * 35) % 360;
      const secondaryHue = (primaryHue + 55) % 360;

      el.style.setProperty('--px', `${curX.toFixed(1)}px`);
      el.style.setProperty('--py', `${curY.toFixed(1)}px`);
      el.style.setProperty('--tx', `${trailX.toFixed(1)}px`);
      el.style.setProperty('--ty', `${trailY.toFixed(1)}px`);
      el.style.setProperty('--hue-a', String(primaryHue));
      el.style.setProperty('--hue-b', String(secondaryHue));
      el.style.setProperty('--pigment-opacity', curOpacity.toFixed(3));

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="cursor-pigment pointer-events-none fixed inset-0 z-0"
    />
  );
}
