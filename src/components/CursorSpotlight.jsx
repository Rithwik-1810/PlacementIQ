import React, { useEffect, useRef } from 'react';

/**
 * CursorSpotlight
 * Smooth radial spotlight that follows the cursor using RAF interpolation.
 * Minimal in light mode (subtle clean white preservation), slightly more visible in dark mode.
 * Completely non-blocking (pointer-events: none).
 */
const CursorSpotlight = () => {
  const spotlightRef = useRef(null);
  const targetPos = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const currentPos = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const animFrameId = useRef(null);

  useEffect(() => {
    // Respect user's motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) return;

    const handlePointerMove = (e) => {
      targetPos.current.x = e.clientX;
      targetPos.current.y = e.clientY;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const animate = () => {
      // Smooth linear interpolation (lerp)
      currentPos.current.x += (targetPos.current.x - currentPos.current.x) * 0.12;
      currentPos.current.y += (targetPos.current.y - currentPos.current.y) * 0.12;

      if (spotlightRef.current) {
        spotlightRef.current.style.transform = `translate3d(${currentPos.current.x - 350}px, ${currentPos.current.y - 350}px, 0)`;
      }

      animFrameId.current = requestAnimationFrame(animate);
    };

    animFrameId.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      <div
        ref={spotlightRef}
        className="w-[700px] h-[700px] rounded-full will-change-transform opacity-60 dark:opacity-40 transition-opacity duration-700"
        style={{
          background: 'radial-gradient(circle, rgba(37, 99, 235, 0.08) 0%, rgba(124, 58, 237, 0.04) 40%, transparent 70%)',
          filter: 'blur(40px)',
        }}
      />
    </div>
  );
};

export default CursorSpotlight;
