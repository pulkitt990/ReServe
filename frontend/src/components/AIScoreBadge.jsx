import React, { useEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';

const DEFAULT_AI_EXPLANATION =
  'Uses simulated AI decision logic based on urgency (45%), distance (30%), capacity (25%), expiry window, and food compatibility.';

export default function AIScoreBadge({
  label,
  explanation = DEFAULT_AI_EXPLANATION,
  align = 'left',
  className = '',
}) {
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const rootRef = useRef(null);
  const open = pinned || hovered;

  useEffect(() => {
    if (!pinned) return undefined;
    const handleOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setPinned(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setPinned(false);
        setHovered(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [pinned]);

  return (
    <div
      ref={rootRef}
      className="relative inline-flex items-center"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setPinned((prev) => !prev);
        }}
        aria-expanded={open}
        aria-label={`${label}. ${explanation}`}
        title={explanation}
        className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
          className ||
          'bg-emerald-100 dark:bg-[#1B4332] text-reserve-dark dark:text-[#52B788] border-emerald-300 dark:border-[#52B788]/40'
        }`}
      >
        <span>{label}</span>
        <Info className="w-3.5 h-3.5 shrink-0 opacity-85" />
      </button>

      {open && (
        <div
          role="tooltip"
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } top-full mt-1.5 z-40 w-60 max-w-[82vw] p-3 rounded-xl bg-[#07130E] text-stone-100 border border-[#52B788]/45 shadow-2xl text-[11px] font-medium leading-relaxed text-left pointer-events-none`}
        >
          {explanation}
        </div>
      )}
    </div>
  );
}
