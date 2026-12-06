import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useIsDarkMode } from '../utils/theme';

const GRID_COLS = 24;
const GRID_ROWS = 16;
const TOTAL_CELLS = GRID_COLS * GRID_ROWS;
const AUTO_REVEAL_RATIO = 0.25;
const TRAIL_LIFETIME_MS = 460;

export default function ScratchReveal() {
  const containerRef = useRef(null);
  const veilCanvasRef = useRef(null);
  const trailCanvasRef = useRef(null);
  const isDark = useIsDarkMode();

  const scratchedGridRef = useRef(new Uint8Array(TOTAL_CELLS));
  const scratchedCountRef = useRef(0);
  const lastPointRef = useRef(null);
  const trailSegmentsRef = useRef([]);
  const trailRafRef = useRef(null);
  const revealTriggeredRef = useRef(false);

  const [isFullyRevealed, setIsFullyRevealed] = useState(false);
  const [revealPercent, setRevealPercent] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseQuery = window.matchMedia('(pointer: coarse)');

    const syncPreferences = () => {
      const reduced = motionQuery.matches;
      setPrefersReducedMotion(reduced);
      if (reduced) {
        revealTriggeredRef.current = true;
        setIsFullyRevealed(true);
      }
      setIsTouchDevice(coarseQuery.matches || navigator.maxTouchPoints > 0);
    };

    const handleFirstTouch = () => setIsTouchDevice(true);

    syncPreferences();
    motionQuery.addEventListener('change', syncPreferences);
    coarseQuery.addEventListener('change', syncPreferences);
    window.addEventListener('touchstart', handleFirstTouch, { passive: true, once: true });

    return () => {
      motionQuery.removeEventListener('change', syncPreferences);
      coarseQuery.removeEventListener('change', syncPreferences);
      window.removeEventListener('touchstart', handleFirstTouch);
    };
  }, []);

  const drawVeilMatte = useCallback(() => {
    const canvas = veilCanvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || revealTriggeredRef.current) return;

    const width = container.offsetWidth;
    const height = container.offsetHeight;
    canvas.width = width;
    canvas.height = height;

    if (trailCanvasRef.current) {
      trailCanvasRef.current.width = width;
      trailCanvasRef.current.height = height;
    }

    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'source-over';

    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      20,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );

    if (isDark) {
      grad.addColorStop(0, 'rgba(10, 29, 21, 0.76)');
      grad.addColorStop(0.5, 'rgba(7, 20, 15, 0.88)');
      grad.addColorStop(1, 'rgba(4, 11, 8, 0.96)');
    } else {
      // Tactile warm cream paper veil for daylight mode (high contrast against #1B4332 text)
      grad.addColorStop(0, 'rgba(244, 242, 236, 0.86)');
      grad.addColorStop(0.55, 'rgba(236, 233, 223, 0.92)');
      grad.addColorStop(1, 'rgba(225, 221, 209, 0.97)');
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle tactile paper/grain texture
    for (let i = 0; i < 2200; i++) {
      if (isDark) {
        ctx.fillStyle =
          i % 9 === 0
            ? 'rgba(82, 183, 136, 0.12)'
            : i % 17 === 0
            ? 'rgba(232, 163, 61, 0.08)'
            : 'rgba(255, 255, 255, 0.03)';
      } else {
        ctx.fillStyle =
          i % 9 === 0
            ? 'rgba(27, 67, 50, 0.09)'
            : i % 17 === 0
            ? 'rgba(180, 83, 9, 0.07)'
            : 'rgba(24, 36, 31, 0.04)';
      }
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, Math.random() * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [isDark]);

  useEffect(() => {
    if (isFullyRevealed || prefersReducedMotion) return undefined;
    drawVeilMatte();
    window.addEventListener('resize', drawVeilMatte);
    return () => window.removeEventListener('resize', drawVeilMatte);
  }, [isFullyRevealed, prefersReducedMotion, drawVeilMatte]);

  const renderTrailFrame = useCallback(() => {
    const drawFrame = () => {
      const trailCanvas = trailCanvasRef.current;
      if (!trailCanvas) {
        trailRafRef.current = null;
        return;
      }
      const ctx = trailCanvas.getContext('2d');
      const now = performance.now();

      ctx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);

      const activeSegments = [];
      for (let i = 0; i < trailSegmentsRef.current.length; i++) {
        const seg = trailSegmentsRef.current[i];
        const age = now - seg.createdAt;
        if (age < TRAIL_LIFETIME_MS) {
          activeSegments.push(seg);
          const alpha = (1 - age / TRAIL_LIFETIME_MS) * 0.42;
          const radius = seg.radius * (0.85 + 0.15 * (1 - age / TRAIL_LIFETIME_MS));

          const glow = ctx.createRadialGradient(seg.x, seg.y, radius * 0.1, seg.x, seg.y, radius);
          glow.addColorStop(0, isDark ? `rgba(116, 198, 157, ${alpha})` : `rgba(45, 106, 79, ${alpha})`);
          glow.addColorStop(0.55, `rgba(82, 183, 136, ${alpha * 0.45})`);
          glow.addColorStop(1, 'rgba(82, 183, 136, 0)');

          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(seg.x, seg.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      trailSegmentsRef.current = activeSegments;
      if (activeSegments.length > 0 && !revealTriggeredRef.current) {
        trailRafRef.current = requestAnimationFrame(drawFrame);
      } else {
        ctx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
        trailRafRef.current = null;
      }
    };

    drawFrame();
  }, [isDark]);

  useEffect(() => {
    return () => {
      if (trailRafRef.current) cancelAnimationFrame(trailRafRef.current);
    };
  }, []);

  const completeReveal = useCallback((scrollToHero = false) => {
    if (revealTriggeredRef.current) {
      if (scrollToHero) {
        document.getElementById('hero-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    revealTriggeredRef.current = true;
    setIsFullyRevealed(true);
    setRevealPercent(100);
    trailSegmentsRef.current = [];
    try {
      window.sessionStorage.setItem('reserve_intro_skipped', '1');
    } catch {
      // Ignore storage errors
    }
    if (scrollToHero) {
      requestAnimationFrame(() => {
        document.getElementById('hero-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, []);

  const markCoverage = useCallback(
    (x, y, radius, width, height) => {
      const effectiveRadius = radius * 0.72;
      const cellW = width / GRID_COLS;
      const cellH = height / GRID_ROWS;

      const minCol = Math.max(0, Math.floor((x - effectiveRadius) / cellW));
      const maxCol = Math.min(GRID_COLS - 1, Math.floor((x + effectiveRadius) / cellW));
      const minRow = Math.max(0, Math.floor((y - effectiveRadius) / cellH));
      const maxRow = Math.min(GRID_ROWS - 1, Math.floor((y + effectiveRadius) / cellH));

      const grid = scratchedGridRef.current;
      let added = 0;

      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          const idx = r * GRID_COLS + c;
          if (grid[idx] === 1) continue;
          const cx = (c + 0.5) * cellW;
          const cy = (r + 0.5) * cellH;
          const dx = cx - x;
          const dy = cy - y;
          if (dx * dx + dy * dy <= effectiveRadius * effectiveRadius) {
            grid[idx] = 1;
            added += 1;
          }
        }
      }

      if (added > 0) {
        scratchedCountRef.current += added;
        const ratio = scratchedCountRef.current / TOTAL_CELLS;
        setRevealPercent(Math.min(100, Math.round((ratio / AUTO_REVEAL_RATIO) * 100)));
        if (ratio >= AUTO_REVEAL_RATIO) {
          completeReveal(false);
        }
      }
    },
    [completeReveal]
  );

  const scratchAt = useCallback(
    (x, y) => {
      if (revealTriggeredRef.current || prefersReducedMotion) return;
      const canvas = veilCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const baseRadius = Math.max(54, Math.min(82, canvas.width * 0.065));

      const prev = lastPointRef.current;
      const dx = prev ? x - prev.x : 0;
      const dy = prev ? y - prev.y : 0;
      const dist = Math.hypot(dx, dy);
      const stepSize = 14;
      const steps = prev ? Math.max(1, Math.ceil(dist / stepSize)) : 1;

      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';

      const now = performance.now();
      for (let s = 1; s <= steps; s++) {
        const px = prev ? prev.x + (dx * s) / steps : x;
        const py = prev ? prev.y + (dy * s) / steps : y;

        const feather = ctx.createRadialGradient(px, py, baseRadius * 0.25, px, py, baseRadius);
        feather.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
        feather.addColorStop(0.55, 'rgba(0, 0, 0, 0.48)');
        feather.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = feather;
        ctx.beginPath();
        ctx.arc(px, py, baseRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        for (let b = 0; b < 5; b++) {
          const angle = Math.random() * Math.PI * 2;
          const jitterDist = baseRadius * (0.45 + Math.random() * 0.48);
          const bx = px + Math.cos(angle) * jitterDist;
          const by = py + Math.sin(angle) * jitterDist;
          ctx.beginPath();
          ctx.arc(bx, by, baseRadius * (0.14 + Math.random() * 0.14), 0, Math.PI * 2);
          ctx.fill();
        }

        if (s % 2 === 0 || steps === 1) {
          trailSegmentsRef.current.push({
            x: px,
            y: py,
            radius: baseRadius * 0.78,
            createdAt: now,
          });
        }

        markCoverage(px, py, baseRadius, canvas.width, canvas.height);
        if (revealTriggeredRef.current) break;
      }

      ctx.restore();
      lastPointRef.current = { x, y };

      if (!trailRafRef.current && trailSegmentsRef.current.length > 0 && !revealTriggeredRef.current) {
        trailRafRef.current = requestAnimationFrame(renderTrailFrame);
      }
    },
    [markCoverage, prefersReducedMotion, renderTrailFrame]
  );

  const getRelativePoint = (clientX, clientY) => {
    const canvas = veilCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handlePointerMove = (e) => {
    if (revealTriggeredRef.current) return;
    if (e.pointerType && e.pointerType !== 'mouse') {
      setIsTouchDevice(true);
    }
    const pt = getRelativePoint(e.clientX, e.clientY);
    if (pt) scratchAt(pt.x, pt.y);
  };

  const handlePointerEnter = (e) => {
    lastPointRef.current = null;
    handlePointerMove(e);
  };

  const resetPointerPath = () => {
    lastPointRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-screen flex items-center justify-center overflow-hidden bg-[#F4F2EC] dark:bg-[#081510]"
    >
      {/* Subtle sunlit / emerald radial atmosphere */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 50% 45%, rgba(82, 183, 136, 0.25) 0%, rgba(27, 67, 50, 0.16) 40%, transparent 74%)'
            : 'radial-gradient(circle at 50% 45%, rgba(82, 183, 136, 0.16) 0%, rgba(27, 67, 50, 0.06) 42%, transparent 74%)',
        }}
      />

      {/* Revealed ReServe Brand Content */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : false}
        animate={{
          opacity: 1,
          scale: isFullyRevealed ? 1 : 0.985,
        }}
        transition={{ duration: prefersReducedMotion ? 0.8 : 0.55, ease: 'easeOut' }}
        className="relative z-10 flex flex-col items-center justify-center pointer-events-none select-none px-6 text-center max-w-4xl"
      >
        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#1B4332] border border-[#2D6A4F] dark:border-[#52B788]/50 text-[#F4F2EC] dark:text-[#D8F3DC] text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] mb-4 shadow-md">
          <span className="w-1.5 h-1.5 rounded-full bg-[#52B788] animate-pulse" />
          AI Surplus Food Rescue Network
        </span>

        <h1 className="text-[4.25rem] sm:text-[7.5rem] lg:text-[10.5rem] font-display font-black leading-[0.95] text-[#1B4332] dark:text-[#E9F7EF] tracking-tighter drop-shadow-[0_4px_24px_rgba(27,67,50,0.14)] dark:drop-shadow-[0_6px_36px_rgba(82,183,136,0.38)]">
          ReServe
        </h1>

        <p className="text-base sm:text-2xl text-[#2D6A4F] dark:text-[#74C69D] font-semibold italic tracking-[0.28em] uppercase mt-3">
          DevOps Edition
        </p>

        <p className="mt-4 text-xs sm:text-sm md:text-base text-[#24322B] dark:text-stone-200 max-w-md font-medium leading-relaxed">
          Kitchens predict and post surplus before it spoils. Intelligent matching dispatches nearby
          NGOs in minutes.
        </p>

        {isFullyRevealed && (
          <motion.span
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mt-8 text-xs font-bold uppercase tracking-widest text-[#1B4332] dark:text-[#52B788] animate-bounce"
          >
            Scroll down to enter ↓
          </motion.span>
        )}
      </motion.div>

      {/* Frosted Scratch Veil + Glowing Green Cursor Trail */}
      <AnimatePresence>
        {!isFullyRevealed && !prefersReducedMotion && (
          <>
            <motion.canvas
              ref={veilCanvasRef}
              initial={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.03 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              onPointerEnter={handlePointerEnter}
              onPointerDown={handlePointerEnter}
              onPointerMove={handlePointerMove}
              onPointerLeave={resetPointerPath}
              onPointerUp={resetPointerPath}
              onPointerCancel={resetPointerPath}
              className={`absolute inset-0 z-20 ${
                isFullyRevealed ? 'pointer-events-none touch-auto' : 'cursor-crosshair touch-none'
              }`}
            />
            <motion.canvas
              ref={trailCanvasRef}
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="absolute inset-0 z-30 pointer-events-none"
            />
          </>
        )}
      </AnimatePresence>

      {/* Move / Swipe Hint + Accessible SKIP Button */}
      <AnimatePresence>
        {!isFullyRevealed && (
          <motion.div
            initial={{ opacity: 0.95 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.35 }}
            className="absolute bottom-24 lg:bottom-10 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-3 w-full max-w-sm px-4"
          >
            {!prefersReducedMotion && (
              <div className="pointer-events-none flex flex-col items-center gap-1.5">
                <span className="animate-pulse font-bold tracking-[0.2em] text-[11px] sm:text-xs uppercase text-[#1B4332] dark:text-[#D8F3DC] drop-shadow-sm text-center whitespace-nowrap">
                  {isTouchDevice ? 'SWIPE TO REVEAL' : 'MOVE TO REVEAL'}
                </span>

                <div className="w-36 h-1 bg-[#1B4332]/20 dark:bg-white/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#2D6A4F] dark:bg-[#52B788] transition-all duration-150"
                    style={{ width: `${revealPercent}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => completeReveal(true)}
              aria-label="Skip intro reveal and enter ReServe"
              className="pointer-events-auto min-h-[44px] px-7 py-3 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52B788] border border-[#2D6A4F] dark:border-[#52B788] text-[#F4F2EC] text-xs font-bold uppercase tracking-widest shadow-[0_8px_22px_rgba(27,67,50,0.28)] transition-all hover:scale-105 cursor-pointer"
            >
              SKIP →
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
