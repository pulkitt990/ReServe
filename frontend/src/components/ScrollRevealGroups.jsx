import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Truck,
} from 'lucide-react';

function useViewportTier() {
  const [tier, setTier] = useState(() => {
    if (typeof window === 'undefined') return 'desktop';
    if (window.innerWidth < 640) return 'mobile';
    if (window.innerWidth < 1024) return 'tablet';
    return 'desktop';
  });

  useEffect(() => {
    const sync = () => {
      if (window.innerWidth < 640) setTier('mobile');
      else if (window.innerWidth < 1024) setTier('tablet');
      else setTier('desktop');
    };
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  return tier;
}

// Trajectory definitions tied continuously to scroll progress [start, end] -> [0..1]
// Left cards enter from far left (-X), right cards from far right (+X), middle cards rise smoothly.
function getFourCardMotion(index, tier) {
  if (tier === 'desktop') {
    const map = [
      { xFrom: -165, yFrom: 0, range: [0.02, 0.84] },   // Left-most slides from left
      { xFrom: -24, yFrom: 28, range: [0.12, 0.92] },   // Inner-left subtle upward + inward
      { xFrom: 24, yFrom: 28, range: [0.18, 0.96] },    // Inner-right subtle upward + inward
      { xFrom: 165, yFrom: 0, range: [0.06, 0.88] },    // Right-most slides from right
    ];
    return map[index] || map[0];
  }

  // Mobile (<640px) & Tablet (640-1023px): smaller horizontal travel, alternating left/right by column
  const amp = tier === 'mobile' ? 46 : 92;
  const staggers = [
    [0.02, 0.82],
    [0.08, 0.88],
    [0.14, 0.93],
    [0.20, 0.98],
  ];
  return {
    xFrom: index % 2 === 0 ? -amp : amp,
    yFrom: tier === 'mobile' ? 10 : 14,
    range: staggers[index] || [0.04, 0.9],
  };
}

function ConvergingCard({
  motionConfig,
  scrollYProgress,
  enableBlur,
  shouldReduceMotion,
  extraStyle,
  className,
  children,
}) {
  const [start, end] = motionConfig.range;

  const x = useTransform(scrollYProgress, [start, end], [motionConfig.xFrom, 0]);
  const y = useTransform(scrollYProgress, [start, end], [motionConfig.yFrom, 0]);
  const scale = useTransform(scrollYProgress, [start, end], [0.94, 1]);
  const opacity = useTransform(scrollYProgress, [start, Math.min(1, start + (end - start) * 0.72), end], [0, 0.85, 1]);
  const filter = useTransform(
    scrollYProgress,
    [start, end],
    enableBlur ? ['blur(3px)', 'blur(0px)'] : ['blur(0px)', 'blur(0px)']
  );

  return (
    <motion.div
      style={
        shouldReduceMotion
          ? extraStyle
          : {
              x,
              y,
              scale,
              opacity,
              ...(enableBlur ? { filter } : {}),
              willChange: 'transform, opacity',
              ...extraStyle,
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* Group 1: Four Impact Metric Cards (Meals Rescued, Food Diverted, CO2e Avoided, Avg Pickup Time) */
export function ScrollImpactMetricsGroup({ metrics }) {
  const groupRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const tier = useViewportTier();
  const enableBlur = tier === 'desktop' && !shouldReduceMotion;

  const { scrollYProgress } = useScroll({
    target: groupRef,
    offset: ['start 0.98', 'start 0.42'],
  });

  return (
    <section ref={groupRef} className="max-w-5xl mx-auto px-6 pb-16 overflow-x-clip">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric, idx) => (
          <ConvergingCard
            key={metric.id}
            motionConfig={getFourCardMotion(idx, tier)}
            scrollYProgress={scrollYProgress}
            enableBlur={enableBlur}
            shouldReduceMotion={shouldReduceMotion}
            className="bg-[#ECE9DF] dark:bg-[#0B1D15] border border-[#1B4332]/15 dark:border-[#52B788]/25 rounded-2xl p-5 shadow-[0_10px_28px_-12px_rgba(27,67,50,0.14)] dark:shadow-lg"
          >
            <div className="text-xs font-bold uppercase tracking-widest text-[#5A6660] dark:text-stone-400">
              {metric.label}
            </div>
            <div className="font-display font-black text-2xl sm:text-3xl text-[#1B4332] dark:text-[#52B788] mt-1.5">
              {metric.value}
            </div>
            <div className="text-xs font-semibold text-[#B45309] dark:text-reserve-urgency mt-1">
              {metric.delta}
            </div>
          </ConvergingCard>
        ))}
      </div>
    </section>
  );
}

/* Group 2: Four Process Cards (Predict, Broadcast, Match, Rescue) with subtle Match glow */
export function ScrollProcessStepsGroup({ steps, activeJourneyIdx, onSelectStep }) {
  const groupRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const tier = useViewportTier();
  const enableBlur = tier === 'desktop' && !shouldReduceMotion;

  const { scrollYProgress } = useScroll({
    target: groupRef,
    offset: ['start 0.98', 'start 0.42'],
  });

  const matchShadow = useTransform(
    scrollYProgress,
    [0.15, 0.7, 1],
    [
      '0 0 0px rgba(82, 183, 136, 0)',
      '0 0 28px rgba(82, 183, 136, 0.34)',
      '0 0 22px rgba(82, 183, 136, 0.24)',
    ]
  );

  return (
    <div ref={groupRef} className="overflow-x-clip py-2 -my-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {steps.map((item, idx) => {
          const selected = idx === activeJourneyIdx;
          const isMatchCard = idx === 2 || item.phase?.toUpperCase() === 'MATCH';

          return (
            <ConvergingCard
              key={item.step}
              motionConfig={getFourCardMotion(idx, tier)}
              scrollYProgress={scrollYProgress}
              enableBlur={enableBlur}
              shouldReduceMotion={shouldReduceMotion}
              extraStyle={
                !shouldReduceMotion && isMatchCard ? { boxShadow: matchShadow } : undefined
              }
              className="rounded-2xl flex"
            >
              <button
                type="button"
                onClick={() => onSelectStep(idx)}
                className={`w-full text-left p-5 rounded-2xl border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#1B4332] dark:bg-[#0A1A14] border-[#1B4332] dark:border-[#52B788] shadow-[0_12px_28px_-12px_rgba(27,67,50,0.28)] dark:shadow-xl text-[#F4F2EC] dark:text-white'
                    : isMatchCard
                    ? 'bg-[#E7ECE6] dark:bg-[#0D2319] border-[#2D6A4F]/45 dark:border-[#52B788]/50 hover:border-[#1B4332] dark:hover:border-[#52B788]'
                    : 'bg-[#ECE9DF] dark:bg-stone-800 border-[#1B4332]/15 dark:border-stone-700 hover:border-[#2D6A4F]/45 dark:hover:border-[#52B788]/50 shadow-[0_10px_24px_-14px_rgba(27,67,50,0.14)]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      selected
                        ? 'bg-[#52B788] text-[#0A1A14]'
                        : isMatchCard
                        ? 'bg-[#1B4332] text-[#D8F3DC] border border-[#2D6A4F] dark:border-[#52B788]/40'
                        : 'bg-[#DFDBD0] dark:bg-stone-700 text-[#18241F] dark:text-stone-300'
                    }`}
                  >
                    {item.step} • {item.phase}
                  </span>
                  <ArrowRight
                    className={`w-4 h-4 ${
                      selected
                        ? 'text-[#74C69D] dark:text-[#52B788]'
                        : isMatchCard
                        ? 'text-[#2D6A4F] dark:text-[#52B788]'
                        : 'text-[#5A6660] dark:text-stone-400'
                    }`}
                  />
                </div>
                <h3
                  className={`font-display font-bold text-lg ${
                    selected ? 'text-[#F4F2EC] dark:text-white' : 'text-[#18241F] dark:text-white'
                  }`}
                >
                  {item.title}
                </h3>
                <p
                  className={`text-xs mt-1.5 leading-relaxed ${
                    selected ? 'text-[#D8F3DC] dark:text-stone-300' : 'text-[#495750] dark:text-stone-400'
                  }`}
                >
                  {item.summary}
                </p>
              </button>
            </ConvergingCard>
          );
        })}
      </div>
    </div>
  );
}

/* Group 3: Two Lower Panels (Pilot Case Study from left, Trust, Safety & Auditability from right) */
export function ScrollCaseTrustGroup({ caseStudy }) {
  const groupRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const tier = useViewportTier();
  const enableBlur = tier === 'desktop' && !shouldReduceMotion;

  const { scrollYProgress } = useScroll({
    target: groupRef,
    offset: ['start 0.98', 'start 0.44'],
  });

  const xTravel = tier === 'mobile' ? 48 : tier === 'tablet' ? 100 : 185;

  const leftX = useTransform(scrollYProgress, [0.02, 0.88], [-xTravel, 0]);
  const leftScale = useTransform(scrollYProgress, [0.02, 0.88], [0.94, 1]);
  const leftOpacity = useTransform(scrollYProgress, [0.02, 0.65, 0.88], [0, 0.85, 1]);
  const leftFilter = useTransform(
    scrollYProgress,
    [0.02, 0.88],
    enableBlur ? ['blur(3px)', 'blur(0px)'] : ['blur(0px)', 'blur(0px)']
  );

  const rightX = useTransform(scrollYProgress, [0.1, 0.96], [xTravel, 0]);
  const rightScale = useTransform(scrollYProgress, [0.1, 0.96], [0.94, 1]);
  const rightOpacity = useTransform(scrollYProgress, [0.1, 0.72, 0.96], [0, 0.85, 1]);
  const rightFilter = useTransform(
    scrollYProgress,
    [0.1, 0.96],
    enableBlur ? ['blur(3px)', 'blur(0px)'] : ['blur(0px)', 'blur(0px)']
  );

  return (
    <section
      ref={groupRef}
      className="max-w-6xl mx-auto px-6 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-x-clip"
    >
      <motion.div
        style={
          shouldReduceMotion
            ? undefined
            : {
                x: leftX,
                scale: leftScale,
                opacity: leftOpacity,
                ...(enableBlur ? { filter: leftFilter } : {}),
                willChange: 'transform, opacity',
              }
        }
        className="lg:col-span-7 min-w-0 bg-[#ECE9DF] dark:bg-stone-800 border border-[#1B4332]/20 dark:border-[#52B788]/30 rounded-[2rem] p-6 sm:p-8 flex flex-col justify-between shadow-[0_16px_34px_-16px_rgba(27,67,50,0.16)] dark:shadow-xl"
      >
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#1B4332] dark:text-[#52B788] mb-3">
            <Award className="w-4 h-4 text-[#B45309] dark:text-reserve-urgency" />
            Pilot Case Study • {caseStudy.partner}
          </div>
          <h3 className="font-display font-black text-2xl sm:text-3xl text-[#18241F] dark:text-white">
            {caseStudy.headline}
          </h3>
          <p className="text-sm text-[#3E4C45] dark:text-stone-300 leading-relaxed mt-3">
            {caseStudy.story}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-[#1B4332]/15 dark:border-stone-700">
          {caseStudy.stats.map((st) => (
            <div
              key={st.label}
              className="bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-3"
            >
              <div className="font-display font-black text-xl text-[#1B4332] dark:text-[#52B788]">
                {st.value}
              </div>
              <div className="text-[11px] text-[#495750] dark:text-stone-400 mt-0.5">
                {st.label}
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div
        style={
          shouldReduceMotion
            ? undefined
            : {
                x: rightX,
                scale: rightScale,
                opacity: rightOpacity,
                ...(enableBlur ? { filter: rightFilter } : {}),
                willChange: 'transform, opacity',
              }
        }
        className="lg:col-span-5 bg-[#ECE9DF] dark:bg-stone-800 border border-[#1B4332]/20 dark:border-stone-700 rounded-[2rem] p-6 sm:p-8 space-y-4 shadow-[0_16px_34px_-16px_rgba(27,67,50,0.16)] dark:shadow-xl"
      >
        <div className="text-xs font-bold uppercase tracking-widest text-[#B45309] dark:text-reserve-urgency">
          Trust, Safety &amp; Auditability
        </div>
        <h3 className="font-display font-black text-2xl text-[#18241F] dark:text-white">
          Engineered for real kitchens
        </h3>
        <ul className="space-y-3.5 text-sm text-[#3E4C45] dark:text-stone-300">
          <li className="flex items-start gap-3">
            <Clock className="w-4 h-4 text-[#B45309] dark:text-reserve-urgency shrink-0 mt-1" />
            <span>
              <strong className="text-[#18241F] dark:text-white">20-Minute Transit Guard:</strong>{' '}
              Matches are rejected if travel time + 20m check exceeds expiry.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788] shrink-0 mt-1" />
            <span>
              <strong className="text-[#18241F] dark:text-white">Verified NGOs Only:</strong>{' '}
              Shelters require registration approval before receiving food dispatches.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <BarChart3 className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788] shrink-0 mt-1" />
            <span>
              <strong className="text-[#18241F] dark:text-white">Explainable Scoring:</strong>{' '}
              Every match includes plain-English reasoning and reproducible audit JSON.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Truck className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788] shrink-0 mt-1" />
            <span>
              <strong className="text-[#18241F] dark:text-white">Verified Handoff Confirmation:</strong>{' '}
              Pickup verification updates capacity and CO₂ metrics within this demo session.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Lock className="w-4 h-4 text-[#B45309] dark:text-reserve-urgency shrink-0 mt-1" />
            <span>
              <strong className="text-[#18241F] dark:text-white">Scoped AI Logic:</strong>{' '}
              Uses simulated AI decision logic scoped to your browser demo session.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788] shrink-0 mt-1" />
            <span>
              <strong className="text-[#18241F] dark:text-white">Zero-Waste SLA:</strong>{' '}
              Automatic urgent prioritization for batches under 90 minutes.
            </span>
          </li>
        </ul>
      </motion.div>
    </section>
  );
}
