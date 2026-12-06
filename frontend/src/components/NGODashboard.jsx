import React, { useMemo, useState } from 'react';
import {
  HeartHandshake,
  CheckCircle2,
  Package,
  Clock,
  Building,
  MapPin,
  Navigation,
  Sparkles,
  ShieldCheck,
  Truck,
  Sliders,
} from 'lucide-react';
import { ACTIVE_NGO_PROFILE } from '../data/mockReServeData';
import { evaluateMatchForNGO } from '../utils/matching';
import { UrgencyOrb3D } from './RescueNetwork3D';
import { useIsDarkMode } from '../utils/theme';
import AIScoreBadge from './AIScoreBadge';

function projectCoordsToMap(lat, lon) {
  const minLat = 28.554;
  const maxLat = 28.592;
  const minLon = 77.304;
  const maxLon = 77.342;
  const xPct = Math.min(90, Math.max(10, ((lon - minLon) / (maxLon - minLon)) * 80 + 10));
  const yPct = Math.min(88, Math.max(12, 90 - ((lat - minLat) / (maxLat - minLat)) * 78));
  return { x: xPct, y: yPct };
}

export default function NGODashboard({
  currentUser = null,
  isDemoMode = false,
  notifications = [],
  listings,
  loading = false,
  ngoTotalCapacity,
  onChangeNgoTotalCapacity,
  formatCountdown,
  handleAutoAllocate,
  handleUpdateStatus,
}) {
  const [localTotalCapacity, setLocalTotalCapacity] = useState(
    currentUser?.role === 'ngo' && currentUser?.totalCapacityMeals
      ? currentUser.totalCapacityMeals
      : ACTIVE_NGO_PROFILE.total_capacity_meals
  );
  const totalCapacity =
    typeof ngoTotalCapacity === 'number' ? ngoTotalCapacity : localTotalCapacity;
  const setTotalCapacity = (nextVal) => {
    const resolved = typeof nextVal === 'function' ? nextVal(totalCapacity) : nextVal;
    if (onChangeNgoTotalCapacity) {
      onChangeNgoTotalCapacity(resolved);
    } else {
      setLocalTotalCapacity(resolved);
    }
  };
  const [selectedListingId, setSelectedListingId] = useState(null);
  const [allocatingId, setAllocatingId] = useState(null);
  const [handoverInputs, setHandoverInputs] = useState({});
  const isDark = useIsDarkMode();

  const ngoId = currentUser?.ngoId || ACTIVE_NGO_PROFILE.id;
  const ngoName =
    currentUser?.role === 'ngo' && currentUser?.organization
      ? currentUser.organization
      : ACTIVE_NGO_PROFILE.name;

  const isForCurrentNgo = useMemo(
    () => (l) =>
      l.allocated_ngo_id === ngoId ||
      l.allocated_ngo_name === ngoName ||
      (!l.allocated_ngo_id && !l.allocated_ngo_name && ngoId === 'ngo-hope-haven'),
    [ngoId, ngoName]
  );

  const allocatedListings = useMemo(
    () =>
      listings.filter(
        (l) => (l.status === 'allocated' || l.status === 'in_transit') && isForCurrentNgo(l)
      ),
    [listings, isForCurrentNgo]
  );

  const pickedUpListings = useMemo(
    () => listings.filter((l) => l.status === 'picked_up' && isForCurrentNgo(l)),
    [listings, isForCurrentNgo]
  );

  const allocatedMealsInUse = useMemo(
    () => allocatedListings.reduce((sum, l) => sum + (l.quantity_meals || 0), 0),
    [allocatedListings]
  );

  const availableCapacity = Math.max(0, totalCapacity - allocatedMealsInUse);
  const capacityUsedPct =
    totalCapacity > 0 ? Math.min(100, Math.round((allocatedMealsInUse / totalCapacity) * 100)) : 100;

  const currentNgo = useMemo(
    () => ({
      ...ACTIVE_NGO_PROFILE,
      id: ngoId,
      name: ngoName,
      registration_number:
        currentUser?.role === 'ngo' && currentUser?.registrationNumber
          ? currentUser.registrationNumber
          : ACTIVE_NGO_PROFILE.registration_number,
      verified:
        currentUser?.role === 'ngo' && currentUser?.verified !== undefined
          ? currentUser.verified
          : ACTIVE_NGO_PROFILE.verified,
      total_capacity_meals: totalCapacity,
      current_capacity_meals: availableCapacity,
    }),
    [currentUser, ngoId, ngoName, totalCapacity, availableCapacity]
  );

  const rankedOpenListings = useMemo(() => {
    const open = listings.filter((l) => l.status === 'open' && l.minutes_to_expiry > 0);
    return open
      .map((item) => ({
        item,
        match: evaluateMatchForNGO(item, currentNgo),
      }))
      .sort((a, b) => {
        if (a.match.isFeasible !== b.match.isFeasible) {
          return a.match.isFeasible ? -1 : 1;
        }
        return b.match.totalScore - a.match.totalScore;
      });
  }, [listings, currentNgo]);

  const bestCandidate = rankedOpenListings[0] || null;
  const focusedCandidate =
    rankedOpenListings.find((entry) => entry.item.id === selectedListingId) || bestCandidate;

  const ngoPoint = projectCoordsToMap(currentNgo.latitude, currentNgo.longitude);

  const triggerAllocate = async (listingId, options = {}) => {
    setAllocatingId(listingId);
    try {
      await handleAutoAllocate(listingId, currentNgo, {
        ...options,
        forceSingleNgo: true,
      });
    } finally {
      setAllocatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Transparency & Recent Dispatch Feed */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-800 rounded-2xl px-4 py-3 text-xs">
        <div className="flex items-center gap-2 text-[#18241F] dark:text-stone-200 font-semibold">
          <span className="w-2 h-2 rounded-full bg-[#52B788]" />
          <span>{currentNgo.name}</span>
          <span className="text-[#5A6660] dark:text-stone-400">• {currentNgo.registration_number}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-[#DCECE1] dark:bg-[#1B4332] text-[#1B4332] dark:text-[#52B788] text-[10px] font-bold uppercase tracking-wider">
            {isDemoMode ? 'Interactive Demo • Simulated local data' : 'Verified Shelter Session'}
          </span>
          {notifications[0] && (
            <span className="text-[11px] text-[#5A6660] dark:text-stone-400 truncate max-w-xs">
              Latest: {notifications[0].message}
            </span>
          )}
        </div>
      </div>

      {/* TOP ROW: AI Rescue Match Card + Shelter Capacity Meter */}
      <section id="ngo-match" className="scroll-mt-20 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#ECE9DF] dark:bg-[#0A1A14] border border-emerald-200 dark:border-[#52B788]/40 rounded-[2rem] p-6 flex flex-col justify-between space-y-5 shadow-2xl">
          {bestCandidate && bestCandidate.match.isFeasible ? (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#B45309] dark:text-reserve-urgency">
                    <Sparkles className="w-4 h-4" />
                    AI Rescue Match • Best Pickup
                  </span>
                  <AIScoreBadge
                    label={`${bestCandidate.match.matchPercent}% Match Score`}
                    align="right"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display font-black text-2xl text-[#18241F] dark:text-white">
                      {bestCandidate.item.title}
                    </h3>
                    <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-1 flex items-center gap-2">
                      <Building className="w-3.5 h-3.5 text-reserve-primary dark:text-[#52B788]" />
                      {bestCandidate.item.donor_name || 'Verified Kitchen'} •{' '}
                      <span className="text-[#18241F] dark:text-white font-bold">
                        {bestCandidate.item.quantity_meals} meals
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 self-start">
                    <UrgencyOrb3D minutesLeft={bestCandidate.item.minutes_to_expiry} />
                    <div className="bg-[#E4E0D4] dark:bg-stone-900 border border-[#1B4332]/15 dark:border-stone-700 rounded-xl px-3.5 py-2 text-right">
                      <div className="text-[10px] font-bold uppercase text-[#5A6660] dark:text-stone-400">
                        Pickup Window
                      </div>
                      <div className="font-display text-lg font-black text-reserve-dark dark:text-[#52B788] tabular-nums">
                        {formatCountdown(bestCandidate.item.minutes_to_expiry).clock ||
                          formatCountdown(bestCandidate.item.minutes_to_expiry).text}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5 Explicit Weighted AI Selection Reasons */}
                <div className="mt-4 bg-[#E4E0D4] dark:bg-stone-800/80 border border-emerald-200 dark:border-[#52B788]/30 rounded-2xl p-4 space-y-3">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-reserve-primary dark:text-[#52B788]">
                    Why This NGO Was Selected
                  </div>
                  <p className="text-xs sm:text-sm text-[#323F38] dark:text-stone-200 font-medium leading-relaxed">
                    {bestCandidate.match.explainableSummary}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-[11px]">
                    <div className="bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-2">
                      <div className="text-[#5A6660] dark:text-stone-400">Distance (30%)</div>
                      <div className="text-[#18241F] dark:text-white font-bold mt-0.5">
                        {bestCandidate.match.distanceKm} km ({bestCandidate.match.travelMin}m)
                      </div>
                    </div>
                    <div className="bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-2">
                      <div className="text-[#5A6660] dark:text-stone-400">Food Fit</div>
                      <div className="text-reserve-primary dark:text-[#52B788] font-bold mt-0.5 capitalize">
                        {(bestCandidate.item.food_type || 'cooked').replace('_', ' ')}
                      </div>
                    </div>
                    <div className="bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-2">
                      <div className="text-[#5A6660] dark:text-stone-400">Capacity (25%)</div>
                      <div className="text-[#18241F] dark:text-white font-bold mt-0.5">
                        {bestCandidate.item.quantity_meals}/{availableCapacity} free
                      </div>
                    </div>
                    <div className="bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-2">
                      <div className="text-[#5A6660] dark:text-stone-400">Window Fit</div>
                      <div className="text-reserve-primary dark:text-[#52B788] font-bold mt-0.5">
                        +{bestCandidate.match.marginMin}m buffer
                      </div>
                    </div>
                    <div className="bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-2 col-span-2 sm:col-span-1">
                      <div className="text-[#5A6660] dark:text-stone-400">Urgency (45%)</div>
                      <div className="text-[#B45309] dark:text-reserve-urgency font-bold mt-0.5">
                        {bestCandidate.match.urgencyScore}% priority
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#1B4332]/15 dark:border-stone-800">
                <span className="text-xs text-[#5A6660] dark:text-stone-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-reserve-primary dark:text-[#52B788]" />
                  Verified Partner {currentNgo.registration_number}
                </span>
                <button
                  type="button"
                  disabled={!bestCandidate.match.isFeasible || allocatingId === bestCandidate.item.id}
                  onClick={() => triggerAllocate(bestCandidate.item.id)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <HeartHandshake className="w-4 h-4 text-[#E8A33D]" />
                  {allocatingId === bestCandidate.item.id
                    ? 'Assigning Route...'
                    : 'Claim Best Rescue Match'}
                </button>
              </div>
            </>
          ) : bestCandidate ? (
            <div className="py-10 text-center space-y-2.5">
              <Package className="w-10 h-10 text-[#B45309] dark:text-[#E8A33D] mx-auto" />
              <h3 className="font-display font-bold text-lg text-[#18241F] dark:text-white">
                No feasible AI rescue match right now
              </h3>
              <p className="text-xs text-[#5A6660] dark:text-stone-300 max-w-md mx-auto leading-relaxed">
                {bestCandidate.match.rejectionReason}. Increase shelter capacity above{' '}
                <span className="font-bold">{bestCandidate.item.quantity_meals} meals</span> or wait for batches within the 20-minute transit safety margin.
              </p>
            </div>
          ) : (
            <div className="py-10 text-center space-y-2">
              <Package className="w-10 h-10 text-stone-400 mx-auto" />
              <h3 className="font-display font-bold text-lg text-[#18241F] dark:text-white">
                No open surplus awaiting dispatch
              </h3>
              <p className="text-xs text-[#5A6660] dark:text-stone-400 max-w-sm mx-auto">
                Post a batch in Donor Console to test simulated AI matching.
              </p>
            </div>
          )}
        </div>

        {/* Shelter Capacity Meter */}
        <div className="lg:col-span-5 bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-[2rem] p-6 flex flex-col justify-between space-y-4 shadow-xl">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-reserve-primary dark:text-[#52B788]" />
                <h3 className="font-display text-xl font-bold text-[#18241F] dark:text-white">
                  Shelter Capacity Settings
                </h3>
              </div>
              <span className="text-xs text-reserve-primary dark:text-[#52B788] font-bold">
                {availableCapacity} slots free
              </span>
            </div>

            <p className="text-xs text-[#5A6660] dark:text-stone-400 mb-4">
              {currentNgo.name} ({currentNgo.registration_number}) • Cold storage active
            </p>

            <div className="bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#5A6660] dark:text-stone-400 font-bold uppercase">
                  Utilization
                </span>
                <span className="font-bold text-[#18241F] dark:text-white">
                  {allocatedMealsInUse} reserved / {totalCapacity} max ({capacityUsedPct}%)
                </span>
              </div>

              <div
                className="w-full h-3 bg-stone-200 dark:bg-stone-800 rounded-full overflow-hidden border border-[#1B4332]/25 dark:border-stone-700"
                role="progressbar"
                aria-valuenow={capacityUsedPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Shelter capacity utilization"
              >
                <div
                  className={`h-full transition-all duration-300 ${
                    capacityUsedPct > 85 ? 'bg-[#E8A33D]' : 'bg-[#52B788]'
                  }`}
                  style={{ width: `${capacityUsedPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label
                  htmlFor="ngo-cap-slider"
                  className="text-xs font-bold text-[#323F38] dark:text-stone-200"
                >
                  Max Daily Meals
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTotalCapacity((c) => Math.max(20, c - 10))}
                    className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-[#ECE9DF] dark:bg-stone-800 border border-[#1B4332]/25 dark:border-stone-600 text-[#18241F] dark:text-white font-bold text-base hover:border-[#52B788] cursor-pointer"
                    aria-label="Decrease capacity by 10"
                  >
                    -
                  </button>
                  <span className="text-sm font-bold text-reserve-dark dark:text-[#52B788] w-12 text-center">
                    {totalCapacity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTotalCapacity((c) => Math.min(350, c + 10))}
                    className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-[#ECE9DF] dark:bg-stone-800 border border-[#1B4332]/25 dark:border-stone-600 text-[#18241F] dark:text-white font-bold text-base hover:border-[#52B788] cursor-pointer"
                    aria-label="Increase capacity by 10"
                  >
                    +
                  </button>
                </div>
              </div>

              <input
                id="ngo-cap-slider"
                type="range"
                min="20"
                max="300"
                step="5"
                value={totalCapacity}
                onChange={(e) => setTotalCapacity(Number(e.target.value))}
                className="reserve-slider w-full accent-[#52B788] cursor-pointer"
              />
            </div>
          </div>

          <div className="text-xs text-[#5A6660] dark:text-stone-400 bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-3 flex items-center justify-between">
            <span>Pickup Hours</span>
            <span className="font-bold text-[#18241F] dark:text-white">{currentNgo.pickup_hours}</span>
          </div>
        </div>
      </section>

      {/* MIDDLE ROW: Rescue Map + Route / ETA */}
      <section id="ngo-map" className="scroll-mt-20 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-[2rem] p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-xl font-bold text-[#18241F] dark:text-white flex items-center gap-2">
                <MapPin className="w-5 h-5 text-reserve-primary dark:text-[#52B788]" />
                Simulated Rescue Map
              </h3>
              <p className="text-xs text-[#5A6660] dark:text-stone-400">
                Select any kitchen pin to inspect distance, route, and arrival buffer.
              </p>
            </div>
            <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#DFDBD0] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 text-[#323F38] dark:text-stone-300">
              25 km/h urban speed
            </span>
          </div>

          <div className="relative w-full h-64 sm:h-72 bg-[#EAE7DD] dark:bg-[#0A1A14] border border-[#1B4332]/20 dark:border-stone-700 rounded-2xl overflow-hidden select-none">
            <svg
              viewBox="0 0 100 100"
              className="w-full h-full select-none"
              role="img"
              aria-label="Rescue dispatch schematic map"
            >
              <circle
                cx={ngoPoint.x}
                cy={ngoPoint.y}
                r="16"
                fill="none"
                stroke={isDark ? 'rgba(82, 183, 136, 0.2)' : 'rgba(27, 67, 50, 0.22)'}
                strokeWidth="0.4"
                strokeDasharray="1.5 1.5"
              />
              <circle
                cx={ngoPoint.x}
                cy={ngoPoint.y}
                r="32"
                fill="none"
                stroke={isDark ? 'rgba(82, 183, 136, 0.1)' : 'rgba(27, 67, 50, 0.14)'}
                strokeWidth="0.4"
                strokeDasharray="1.5 1.5"
              />

              {focusedCandidate && (() => {
                const pt = projectCoordsToMap(
                  focusedCandidate.item.latitude ?? 28.57,
                  focusedCandidate.item.longitude ?? 77.32
                );
                return (
                  <line
                    x1={pt.x}
                    y1={pt.y}
                    x2={ngoPoint.x}
                    y2={ngoPoint.y}
                    stroke={isDark ? '#52B788' : '#2D6A4F'}
                    strokeWidth="0.9"
                    strokeDasharray="2 1.5"
                  />
                );
              })()}

              <g>
                <title>{currentNgo.name} (NGO Hub)</title>
                <circle cx={ngoPoint.x} cy={ngoPoint.y} r="3.4" fill={isDark ? '#52B788' : '#1B4332'} opacity="0.22" />
                <circle cx={ngoPoint.x} cy={ngoPoint.y} r="1.8" fill={isDark ? '#52B788' : '#1B4332'} />
              </g>

              {rankedOpenListings.map(({ item, match }) => {
                const pt = projectCoordsToMap(item.latitude ?? 28.57, item.longitude ?? 77.32);
                const isFocused = focusedCandidate?.item.id === item.id;
                const fill = !match.isFeasible
                  ? '#DC2626'
                  : item.minutes_to_expiry < 90
                  ? isDark
                    ? '#E8A33D'
                    : '#D97706'
                  : isDark
                  ? '#52B788'
                  : '#2D6A4F';
                const pinLabel = `${item.donor_name || 'Kitchen'}: ${item.title} (${match.distanceKm} km, ${match.travelMin} min ETA)`;
                return (
                  <g
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    aria-label={pinLabel}
                    onClick={() => setSelectedListingId(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedListingId(item.id);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    <title>{pinLabel}</title>
                    {isFocused && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="4.2"
                        fill="none"
                        stroke={isDark ? '#52B788' : '#1B4332'}
                        strokeWidth="0.6"
                      />
                    )}
                    <circle cx={pt.x} cy={pt.y} r="2.4" fill={fill} stroke={isDark ? '#0A1A14' : '#F4F2EC'} strokeWidth="0.5" />
                  </g>
                );
              })}
            </svg>

            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 bg-[#F4F2EC]/95 dark:bg-stone-900/95 border border-[#1B4332]/20 dark:border-stone-700 rounded-xl px-3 py-2 text-[11px]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-[#1B4332] dark:text-[#52B788] font-bold">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1B4332] dark:bg-[#52B788]" />
                  NGO Hub
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#B45309] dark:text-[#E8A33D] font-bold">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] dark:bg-[#E8A33D]" />
                  Urgent &lt;90m
                </span>
              </div>
              {focusedCandidate && (
                <span className="text-[#1B4332] dark:text-[#52B788] font-bold">
                  Route: {focusedCandidate.match.distanceKm} km ({focusedCandidate.match.travelMin}m)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Route / ETA Telemetry */}
        <div className="lg:col-span-5 bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-[2rem] p-6 flex flex-col justify-between space-y-4 shadow-xl">
          {focusedCandidate ? (
            <>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold text-[#18241F] dark:text-white flex items-center gap-2">
                    <Navigation className="w-5 h-5 text-[#B45309] dark:text-reserve-urgency" />
                    Route &amp; ETA
                  </h3>
                  <span className="text-xs font-bold text-reserve-primary dark:text-[#52B788]">
                    {focusedCandidate.match.travelMin} min drive
                  </span>
                </div>

                <div className="bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-4 space-y-2">
                  <div className="text-[11px] font-bold uppercase text-[#5A6660] dark:text-stone-400">
                    Pickup Origin
                  </div>
                  <div className="font-display font-bold text-base text-[#18241F] dark:text-white">
                    {focusedCandidate.item.donor_name || 'Verified Kitchen'}
                  </div>
                  <div className="text-xs text-[#3E4C45] dark:text-stone-300 flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-reserve-primary dark:text-[#52B788] shrink-0 mt-0.5" />
                    <span>{focusedCandidate.item.pickup_address}</span>
                  </div>
                  <div className="text-xs text-[#5A6660] dark:text-stone-400 pt-2 border-t border-[#1B4332]/15 dark:border-stone-800">
                    Handling:{' '}
                    <span className="text-[#323F38] dark:text-stone-200">
                      {focusedCandidate.item.handling_note ||
                        focusedCandidate.item.description ||
                        'Insulated container handoff'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-3">
                    <div className="text-[10px] uppercase text-[#5A6660] dark:text-stone-400 font-bold">
                      Transit + 20m Buffer
                    </div>
                    <div className="font-bold text-base text-[#18241F] dark:text-white mt-1">
                      {focusedCandidate.match.travelMin + 20} min total
                    </div>
                  </div>
                  <div className="bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-3">
                    <div className="text-[10px] uppercase text-[#5A6660] dark:text-stone-400 font-bold">
                      Arrival Margin
                    </div>
                    <div
                      className={`font-bold text-base mt-1 ${
                        focusedCandidate.match.marginMin >= 0
                          ? 'text-reserve-primary dark:text-[#52B788]'
                          : 'text-red-500'
                      }`}
                    >
                      {focusedCandidate.match.marginMin >= 0
                        ? `+${focusedCandidate.match.marginMin} min safe`
                        : 'Window missed'}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={
                  !focusedCandidate.match.isFeasible ||
                  allocatingId === focusedCandidate.item.id
                }
                onClick={() =>
                  triggerAllocate(focusedCandidate.item.id, { dispatchImmediately: true })
                }
                className="w-full min-h-[44px] py-3 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 disabled:opacity-50 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Truck className="w-4 h-4 text-[#52B788]" />
                {focusedCandidate.match.isFeasible
                  ? `Dispatch Pickup (${focusedCandidate.item.quantity_meals} meals)`
                  : focusedCandidate.match.rejectionReason}
              </button>
            </>
          ) : (
            <div className="py-10 text-center text-xs text-[#5A6660] dark:text-stone-400">
              Select an open listing to preview route and ETA.
            </div>
          )}
        </div>
      </section>

      {/* PRIORITY QUEUE */}
      <section id="ngo-queue" className="scroll-mt-20 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl font-bold text-reserve-dark dark:text-white flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-[#B45309] dark:text-reserve-urgency" />
            Priority Rescue Queue
          </h3>
          <span className="text-xs text-[#5A6660] dark:text-stone-400 font-bold">
            Urgency (45%) • Proximity (30%) • Capacity (25%)
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-52 bg-[#ECE9DF] dark:bg-stone-800 border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-5 animate-pulse space-y-3"
              >
                <div className="h-4 w-24 bg-stone-200 dark:bg-stone-700 rounded" />
                <div className="h-6 w-2/3 bg-stone-200 dark:bg-stone-700 rounded" />
                <div className="h-14 w-full bg-[#DFDBD0] dark:bg-stone-900 rounded" />
              </div>
            ))}
          </div>
        ) : rankedOpenListings.length === 0 ? (
          <div className="p-10 text-center bg-[#ECE9DF] dark:bg-stone-800 rounded-2xl border border-dashed border-[#1B4332]/25 dark:border-stone-600 space-y-2">
            <Package className="w-9 h-9 text-stone-400 mx-auto" />
            <p className="text-[#18241F] dark:text-white font-bold text-sm">Priority queue is clear</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {rankedOpenListings.map(({ item, match }, index) => {
              const countdown = formatCountdown(item.minutes_to_expiry);
              const isSelected = focusedCandidate?.item.id === item.id;

              return (
                <article
                  key={item.id}
                  onClick={() => setSelectedListingId(item.id)}
                  className={`bg-[#ECE9DF] dark:bg-stone-800/90 rounded-2xl border transition-all flex flex-col justify-between cursor-pointer shadow-lg ${
                    isSelected
                      ? 'border-[#52B788] ring-2 ring-[#52B788]/20'
                      : countdown.urgent
                      ? 'border-reserve-urgency'
                      : 'border-[#1B4332]/15 dark:border-stone-700'
                  }`}
                >
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <AIScoreBadge
                        label={`#${index + 1} • ${
                          match.isFeasible ? `${match.matchPercent}% FIT` : 'INELIGIBLE'
                        }`}
                        align="left"
                        className="text-[11px] px-2.5 py-1 rounded-md bg-[#DCECE1] dark:bg-[#1B4332] text-reserve-dark dark:text-[#52B788] border border-emerald-200 dark:border-[#52B788]/30"
                      />

                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${
                          countdown.urgent
                            ? 'bg-amber-100 dark:bg-[#E8A33D]/20 text-amber-800 dark:text-[#E8A33D] border border-amber-300 dark:border-[#E8A33D]/40'
                            : 'bg-[#DFDBD0] dark:bg-[#0A1A14] text-[#323F38] dark:text-stone-300'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {countdown.text}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-display font-bold text-lg text-[#18241F] dark:text-white leading-snug">
                        {item.title}
                      </h4>
                      <div className="flex items-center gap-2 mt-1 text-xs">
                        <span className="font-display font-extrabold text-reserve-primary dark:text-[#52B788] text-base">
                          {item.quantity_meals} meals
                        </span>
                        <span className="text-stone-300 dark:text-stone-600">•</span>
                        <span className="text-[#5A6660] dark:text-stone-400">
                          {match.distanceKm} km ({match.travelMin}m ETA)
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-[#3E4C45] dark:text-stone-300 bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-3 leading-relaxed">
                      {match.isFeasible ? match.explainableSummary : match.rejectionReason}
                    </p>
                    {(item.storage_temp || (item.allergens && item.allergens.length > 0)) && (
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                        {item.storage_temp && (
                          <span className="px-2 py-0.5 rounded bg-[#DFDBD0] dark:bg-stone-900 text-[#1B4332] dark:text-[#74C69D]">
                            {item.storage_temp.replace('_', ' ').toUpperCase()}
                          </span>
                        )}
                        {item.allergens?.map((alg) => (
                          <span
                            key={alg}
                            className="px-2 py-0.5 rounded bg-amber-100 dark:bg-[#E8A33D]/15 text-amber-900 dark:text-[#E8A33D]"
                          >
                            {alg === 'None' ? 'Allergen Free' : `Allergen: ${alg}`}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="px-5 py-3.5 bg-[#E4E0D4] dark:bg-[#0A1A14] border-t border-[#1B4332]/15 dark:border-stone-700 rounded-b-2xl">
                    <button
                      type="button"
                      disabled={!match.isFeasible || allocatingId === item.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerAllocate(item.id);
                      }}
                      className="w-full min-h-[44px] py-3 px-3 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 dark:disabled:text-stone-500 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-[#52B788]/30"
                    >
                      <HeartHandshake className="w-4 h-4 text-[#E8A33D]" />
                      {allocatingId === item.id
                        ? 'Allocating...'
                        : match.isFeasible
                        ? 'Auto-allocate'
                        : 'Unavailable'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* RESCUE CONFIRMATION & HISTORY */}
      <section id="ngo-confirmed" className="scroll-mt-20 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-reserve-dark dark:text-white flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-reserve-primary dark:text-[#52B788]" />
            Rescue Confirmation &amp; History
          </h3>
          <span className="text-xs text-[#5A6660] dark:text-stone-400 font-bold">
            {allocatedListings.length} active • {pickedUpListings.length} completed
          </span>
        </div>

        {allocatedListings.length === 0 && pickedUpListings.length === 0 ? (
          <div className="p-8 text-center bg-[#ECE9DF] dark:bg-stone-800 rounded-2xl border border-dashed border-[#1B4332]/25 dark:border-stone-600 text-xs text-[#5A6660] dark:text-stone-400">
            No rescues claimed yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...allocatedListings, ...pickedUpListings].map((item) => {
              const countdown = formatCountdown(item.minutes_to_expiry);
              const isClaimedOrTransit =
                item.status === 'allocated' || item.status === 'in_transit';
              const isInTransit = item.status === 'in_transit';
              return (
                <div
                  key={item.id}
                  className={`bg-[#ECE9DF] dark:bg-stone-800/90 rounded-2xl border p-5 flex flex-col justify-between gap-4 shadow-lg ${
                    isClaimedOrTransit
                      ? 'border-reserve-urgency'
                      : 'border-emerald-200 dark:border-[#52B788]/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold ${
                          isInTransit
                            ? 'bg-amber-200/80 dark:bg-[#E8A33D]/25 text-amber-900 dark:text-[#E8A33D] border border-amber-300 dark:border-[#E8A33D]/40'
                            : isClaimedOrTransit
                            ? 'bg-[#F5E8D0] dark:bg-[#E8A33D]/15 text-amber-800 dark:text-[#E8A33D] border border-amber-200 dark:border-[#E8A33D]/30'
                            : 'bg-[#DCECE1] dark:bg-[#1B4332] text-reserve-dark dark:text-[#52B788] border border-emerald-200 dark:border-[#52B788]/30'
                        }`}
                      >
                        {isInTransit
                          ? 'En Route • In Transit'
                          : isClaimedOrTransit
                          ? 'Allocated • Ready for Dispatch'
                          : 'Rescued / Completed'}
                      </span>
                      <h4 className="font-display font-bold text-base text-[#18241F] dark:text-white mt-2">
                        {item.title}
                      </h4>
                      <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-1">
                        {item.donor_name || 'Verified Kitchen'} •{' '}
                        <span className="text-reserve-primary dark:text-[#52B788] font-bold">
                          {item.quantity_meals} meals
                        </span>
                      </p>
                    </div>

                    {isClaimedOrTransit ? (
                      <span className="text-xs font-bold text-amber-800 dark:text-[#E8A33D] bg-[#F5E8D0] dark:bg-[#0A1A14] px-2.5 py-1 rounded border border-amber-200 dark:border-[#E8A33D]/30 shrink-0">
                        {countdown.text}
                      </span>
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-reserve-primary dark:text-[#52B788] shrink-0" />
                    )}
                  </div>

                  {item.allocation_explanation && (
                    <p className="text-xs text-[#3E4C45] dark:text-stone-300 bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-3">
                      {item.allocation_explanation}
                    </p>
                  )}

                  {isClaimedOrTransit && (
                    <div className="space-y-2.5">
                      <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-2">
                        <input
                          type="text"
                          value={handoverInputs[item.id] || ''}
                          onChange={(e) =>
                            setHandoverInputs((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder={
                            item.handover_code
                              ? `Code: ${item.handover_code}`
                              : 'Handover code'
                          }
                          aria-label="Pickup verification code"
                          className="w-full min-w-0 xl:flex-1 min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 rounded-xl px-3 py-2 text-xs text-[#18241F] dark:text-white placeholder-[#7A8680]"
                        />
                        {!isInTransit && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(item.id, 'in_transit')}
                            className="w-full xl:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E4E0D4] dark:bg-stone-900 hover:bg-amber-100 dark:hover:bg-[#E8A33D]/20 border border-amber-400/60 dark:border-[#E8A33D]/40 text-amber-900 dark:text-[#E8A33D] text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                          >
                            <Truck className="w-4 h-4" /> Dispatch Pickup
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateStatus(item.id, 'picked_up', {
                              handoverCode: handoverInputs[item.id] || undefined,
                            })
                          }
                          className="w-full xl:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#52B788]" /> Confirm Picked Up
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
