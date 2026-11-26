import { useEffect, useRef, useState } from 'react';

/**
 * Official SquadChat Yellow Bird Mascot with bounded cursor eye tracking.
 * Keeps the original bird body stationary and animates only the pixel eye layer.
 */
export default function SquadMascot({ size = 32, className = '', trackEyes = true }) {
  const containerRef = useRef(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0, tilt: 0 });

  useEffect(() => {
    if (!trackEyes || typeof window === 'undefined') return;

    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ||
      document.documentElement.classList.contains('reduced-motion');
    if (prefersReducedMotion) return;

    let rafId = null;

    const updateGaze = (clientX, clientY) => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = containerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        // Eye center sits around 50% X, 55% Y of the 106x120 mascot
        const centerX = rect.left + rect.width * 0.5;
        const centerY = rect.top + rect.height * 0.55;
        const dx = clientX - centerX;
        const dy = clientY - centerY;
        const dist = Math.hypot(dx, dy);

        if (dist < 1) {
          setEyeOffset({ x: 0, y: 0, tilt: 0 });
          return;
        }

        // Smoothly ramp up with distance, bounded to ±4.2 SVG units so eyes never leave face
        const strength = Math.min(1, dist / 220);
        const maxX = 4.2;
        const maxY = 3.2;
        const nx = (dx / dist) * maxX * strength;
        const ny = (dy / dist) * maxY * strength;
        const tilt = (dx / dist) * 1.8 * strength;

        setEyeOffset({ x: nx, y: ny, tilt });
      });
    };

    const handlePointerMove = (e) => updateGaze(e.clientX, e.clientY);
    const handleTouchMove = (e) => {
      const touch = e.touches?.[0];
      if (touch) updateGaze(touch.clientX, touch.clientY);
    };
    const resetGaze = () => {
      if (rafId) cancelAnimationFrame(rafId);
      setEyeOffset({ x: 0, y: 0, tilt: 0 });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', resetGaze);
    window.addEventListener('blur', resetGaze);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchmove', handleTouchMove);
      document.documentElement.removeEventListener('mouseleave', resetGaze);
      window.removeEventListener('blur', resetGaze);
    };
  }, [trackEyes]);

  const width = Math.round((size * 106) / 120);

  return (
    <div
      ref={containerRef}
      style={{ width: `${width}px`, height: `${size}px` }}
      className={`relative inline-flex items-center justify-center select-none flex-shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Stationary original yellow bird body */}
      <img
        src="/mascot-bird-body.png"
        alt="SquadChat Mascot"
        draggable={false}
        className="w-full h-full object-contain pointer-events-none"
      />

      {/* Independent pixel chevron eye layer */}
      <svg
        viewBox="0 0 106 120"
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
        fill="none"
      >
        <g
          style={{
            transform: `translate3d(${eyeOffset.x.toFixed(2)}px, ${eyeOffset.y.toFixed(2)}px, 0) rotate(${eyeOffset.tilt.toFixed(2)}deg)`,
            transformOrigin: '51px 66px',
            transition: 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1)'
          }}
        >
          {/* Left pixel chevron eye (^): 22..43 x 59..73 */}
          <rect x="29" y="59" width="7" height="7" fill="#FFFFFF" />
          <rect x="22" y="66" width="7" height="7" fill="#FFFFFF" />
          <rect x="36" y="66" width="7" height="7" fill="#FFFFFF" />

          {/* Right pixel chevron eye (^): 60..80 x 59..72 */}
          <rect x="67" y="59" width="7" height="7" fill="#FFFFFF" />
          <rect x="60" y="66" width="7" height="7" fill="#FFFFFF" />
          <rect x="74" y="66" width="7" height="7" fill="#FFFFFF" />
        </g>
      </svg>
    </div>
  );
}
