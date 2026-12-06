import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Utensils,
  Package,
  Clock,
  Building,
  MapPin,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  Plus,
  RefreshCw,
  DollarSign,
  Leaf,
  Zap,
  History,
} from 'lucide-react';
import {
  ACTIVE_DONOR_PROFILE,
  defaultPackagingForFoodType,
  defaultStorageForFoodType,
  formatStorageTempLabel,
} from '../data/mockReServeData';
import { UrgencyOrb3D } from './RescueNetwork3D';
import AIScoreBadge from './AIScoreBadge';

const QUICK_TEMPLATES = [
  {
    label: 'Evening Bakery Box',
    title: 'Assorted Sourdough & Croissant Trays',
    food_type: 'bakery',
    storage_temp: 'ambient',
    packaging_condition: 'sealed_crates',
    qty: 35,
    expiry_hrs: 4,
  },
  {
    label: 'Buffet Pan Excess',
    title: 'Dal Tadka, Steamed Rice & Mixed Veg',
    food_type: 'cooked_meals',
    storage_temp: 'hot_65c',
    packaging_condition: 'sealed_containers',
    qty: 50,
    expiry_hrs: 2.5,
  },
  {
    label: 'Urgent Hot Batch',
    title: 'Freshly Prepared Paneer & Roti Pack',
    food_type: 'cooked_meals',
    storage_temp: 'hot_65c',
    packaging_condition: 'sealed_containers',
    qty: 25,
    expiry_hrs: 1.2,
  },
];

export default function DonorDashboard({
  currentUser = null,
  isDemoMode = false,
  notifications = [],
  forecasts,
  onGenerateForecast,
  forecastLoading,
  listings,
  loading,
  onCreateListing,
  onAutoAllocate,
  setShowCreateModal,
  formatCountdown,
}) {
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [statusFilter, setStatusFilter] = useState('all');

  const [quickTitle, setQuickTitle] = useState('');
  const [quickFoodType, setQuickFoodType] = useState('bakery');
  const [quickQty, setQuickQty] = useState('35');
  const [quickExpiryHrs, setQuickExpiryHrs] = useState('3.5');
  const [quickPosting, setQuickPosting] = useState(false);
  const [quickError, setQuickError] = useState('');

  const safeForecasts = forecasts || [];
  const tomorrowForecast = safeForecasts[0] || {
    predicted_quantity_meals: 42,
    confidence_lower: 36,
    confidence_upper: 49,
    confidence_pct: 91,
    recommended_action:
      'Pre-schedule 8:30 PM Hope Haven pickup & trim evening loaf batch by 10%',
    estimated_savings_usd: 168,
  };
  const activeDay = safeForecasts[selectedDayIdx] || tomorrowForecast;
  const maxPredicted = Math.max(
    65,
    ...safeForecasts.map((f) => Math.ceil(f.confidence_upper || f.predicted_quantity_meals || 40))
  );

  const savings = useMemo(() => {
    const pickedOrAllocated = listings.filter(
      (l) => l.status === 'picked_up' || l.status === 'allocated' || l.status === 'in_transit'
    );
    const liveMeals = pickedOrAllocated.reduce((acc, item) => acc + (item.quantity_meals || 0), 0);
    const totalMeals = 120 + liveMeals;
    const kgSaved = (totalMeals * ACTIVE_DONOR_PROFILE.kg_per_meal).toFixed(1);
    const moneySaved = Math.round(totalMeals * ACTIVE_DONOR_PROFILE.avg_meal_value_usd);
    const co2Avoided = (totalMeals * ACTIVE_DONOR_PROFILE.co2_kg_per_meal).toFixed(1);
    return { totalMeals, kgSaved, moneySaved, co2Avoided };
  }, [listings]);

  const urgentListings = useMemo(
    () =>
      listings.filter(
        (item) => item.status === 'open' && item.minutes_to_expiry > 0 && item.minutes_to_expiry < 90
      ),
    [listings]
  );

  const rescueHistory = useMemo(
    () =>
      listings.filter(
        (l) => l.status === 'picked_up' || l.status === 'allocated' || l.status === 'in_transit'
      ),
    [listings]
  );

  const filteredListings = useMemo(() => {
    if (statusFilter === 'all') return listings;
    return listings.filter((l) => l.status === statusFilter);
  }, [listings, statusFilter]);

  const applyTemplate = (tpl) => {
    setQuickTitle(tpl.title);
    setQuickFoodType(tpl.food_type);
    setQuickQty(String(tpl.qty));
    setQuickExpiryHrs(String(tpl.expiry_hrs));
    setQuickError('');
  };

  const handleQuickSubmit = async (e) => {
    e.preventDefault();
    setQuickError('');
    const qtyNum = parseInt(quickQty, 10);
    const expNum = parseFloat(quickExpiryHrs);

    if (!quickTitle.trim()) {
      setQuickError('Enter a short food description.');
      return;
    }
    if (!qtyNum || qtyNum <= 0) {
      setQuickError('Meal count must be positive.');
      return;
    }
    if (!expNum || expNum <= 0) {
      setQuickError('Expiry hours must be greater than 0.');
      return;
    }

    setQuickPosting(true);
    try {
      await onCreateListing({
        title: quickTitle.trim(),
        food_type: quickFoodType,
        quantity_meals: qtyNum,
        description: 'Posted via Donor Quick-Dispatch console.',
        pickup_address: ACTIVE_DONOR_PROFILE.address,
        prep_hrs: 1,
        expiry_hrs: expNum,
        dietary_flags: ['vegetarian'],
        storage_temp: defaultStorageForFoodType(quickFoodType),
        packaging_condition: defaultPackagingForFoodType(quickFoodType),
      });
      setQuickTitle('');
    } catch (err) {
      console.error(err);
      setQuickError('Failed to broadcast surplus. Retry or check connection.');
    } finally {
      setQuickPosting(false);
    }
  };

  const activeOrgName =
    currentUser?.role === 'donor' && currentUser?.organization
      ? currentUser.organization
      : ACTIVE_DONOR_PROFILE.name;

  return (
    <div className="space-y-6">
      {/* Transparency & Recent Activity Feed */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-800 rounded-2xl px-4 py-3 text-xs">
        <div className="flex items-center gap-2 text-[#18241F] dark:text-stone-200 font-semibold">
          <span className="w-2 h-2 rounded-full bg-[#52B788]" />
          <span>{activeOrgName}</span>
          <span className="text-[#5A6660] dark:text-stone-400">• {ACTIVE_DONOR_PROFILE.address}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-[#DCECE1] dark:bg-[#1B4332] text-[#1B4332] dark:text-[#52B788] text-[10px] font-bold uppercase tracking-wider">
            {isDemoMode ? 'Interactive Demo • Simulated local data' : 'Verified Kitchen Session'}
          </span>
          {notifications[0] && (
            <span className="text-[11px] text-[#5A6660] dark:text-stone-400 truncate max-w-xs">
              Latest: {notifications[0].message}
            </span>
          )}
        </div>
      </div>

      {/* Urgent Action Alerts */}
      {urgentListings.length > 0 && (
        <section
          aria-label="Urgent action alerts"
          className="bg-amber-50/90 dark:bg-[#0A1A14] border border-amber-300 dark:border-[#E8A33D]/50 rounded-[1.75rem] p-5 space-y-3 shadow-xl"
        >
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <UrgencyOrb3D minutesLeft={urgentListings[0].minutes_to_expiry} />
              <div>
                <div className="flex items-center gap-2 text-amber-800 dark:text-[#E8A33D] font-display font-bold text-lg">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Urgent Perishability Alert
                </div>
                <p className="text-xs text-amber-900/80 dark:text-stone-300 mt-0.5">
                  {urgentListings.length} open batch{urgentListings.length > 1 ? 'es' : ''} under 90
                  minutes — route now to avoid waste.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-amber-200/70 dark:bg-[#E8A33D]/20 text-amber-900 dark:text-[#E8A33D] border border-amber-400/50">
              Priority Dispatch
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {urgentListings.map((item) => {
              const countdown = formatCountdown(item.minutes_to_expiry);
              return (
                <div
                  key={item.id}
                  className="bg-[#ECE9DF] dark:bg-stone-900 border border-amber-200 dark:border-stone-700 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-sm text-[#18241F] dark:text-white">{item.title}</div>
                    <div className="text-xs text-[#5A6660] dark:text-stone-400 mt-0.5">
                      {item.quantity_meals} meals •{' '}
                      <span className="text-amber-700 dark:text-[#E8A33D] font-bold">{countdown.text}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAutoAllocate(item.id, null, { dispatchImmediately: true })}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E8A33D] hover:bg-amber-400 text-[#0A1A14] text-xs font-bold shrink-0 cursor-pointer transition-colors"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Dispatch Nearest NGO
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Savings Strip */}
      <section aria-label="Waste reduction savings" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400">
            <span>Meals Rescued</span>
            <Utensils className="w-4 h-4 text-reserve-primary dark:text-[#52B788]" />
          </div>
          <div className="font-display font-black text-3xl text-[#18241F] dark:text-white mt-2 tabular-nums">
            {savings.totalMeals}
          </div>
          <p className="text-xs text-reserve-primary dark:text-[#52B788] mt-1 font-semibold">
            Sample + simulated session batches
          </p>
        </div>

        <div className="bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400">
            <span>Food Saved</span>
            <Package className="w-4 h-4 text-reserve-primary dark:text-[#52B788]" />
          </div>
          <div className="font-display font-black text-3xl text-[#18241F] dark:text-white mt-2 tabular-nums">
            {savings.kgSaved} kg
          </div>
          <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-1">0.35 kg avg portion</p>
        </div>

        <div className="bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400">
            <span>Est. Savings</span>
            <DollarSign className="w-4 h-4 text-[#B45309] dark:text-reserve-urgency" />
          </div>
          <div className="font-display font-black text-3xl text-reserve-dark dark:text-[#52B788] mt-2 tabular-nums">
            ${savings.moneySaved}
          </div>
          <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-1">Kitchen cost recovered</p>
        </div>

        <div className="bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400">
            <span>CO₂e Avoided</span>
            <Leaf className="w-4 h-4 text-reserve-primary dark:text-[#52B788]" />
          </div>
          <div className="font-display font-black text-3xl text-[#18241F] dark:text-white mt-2 tabular-nums">
            {savings.co2Avoided} kg
          </div>
          <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-1">Landfill emissions saved</p>
        </div>
      </section>

      {/* AI Forecast Card + 7-Day Prediction Chart */}
      <section id="donor-forecast" className="scroll-mt-20 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#ECE9DF] dark:bg-[#0A1A14] border border-emerald-200 dark:border-[#52B788]/35 rounded-[2rem] p-6 flex flex-col justify-between space-y-5 shadow-2xl">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#B45309] dark:text-reserve-urgency">
                <Sparkles className="w-4 h-4" />
                AI Forecast • Simulated Model Output
              </span>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 dark:bg-[#1B4332] text-reserve-dark dark:text-[#52B788] border border-emerald-300 dark:border-[#52B788]/30">
                {activeDay.confidence_pct || 91}% confidence
              </span>
            </div>

            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1">
              {selectedDayIdx === 0
                ? 'Tomorrow Forecast'
                : new Date(activeDay.forecast_for_date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                  })}
            </div>

            <div className="flex items-baseline gap-3">
              <span className="font-display font-black text-4xl text-[#18241F] dark:text-white tabular-nums">
                {Math.round(activeDay.predicted_quantity_meals)} meals
              </span>
              <span className="text-xs text-[#5A6660] dark:text-stone-400">
                ({Math.round(activeDay.confidence_lower || Math.max(10, activeDay.predicted_quantity_meals - 6))}–
                {Math.round(activeDay.confidence_upper || activeDay.predicted_quantity_meals + 7)} range)
              </span>
            </div>

            <div className="mt-4 bg-[#E4E0D4] dark:bg-stone-900 border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-4 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-reserve-primary dark:text-[#52B788]">
                Recommended Action
              </div>
              <p className="text-sm text-[#323F38] dark:text-stone-200 leading-relaxed">
                {activeDay.recommended_action ||
                  'Pre-schedule 8:30 PM Hope Haven pickup & trim evening batch prep by 10%.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#1B4332]/15 dark:border-stone-800">
            <div className="bg-[#E4E0D4] dark:bg-stone-800/80 rounded-xl p-3 border border-[#1B4332]/15 dark:border-stone-700">
              <div className="text-[11px] text-[#5A6660] dark:text-stone-400">Est. Money Saved</div>
              <div className="font-display font-black text-xl text-reserve-dark dark:text-[#52B788] mt-0.5 tabular-nums">
                ${activeDay.estimated_savings_usd || Math.round(activeDay.predicted_quantity_meals * 4)}
              </div>
            </div>
            <div className="bg-[#E4E0D4] dark:bg-stone-800/80 rounded-xl p-3 border border-[#1B4332]/15 dark:border-stone-700">
              <div className="text-[11px] text-[#5A6660] dark:text-stone-400">Decision Engine</div>
              <div className="font-bold text-sm text-[#18241F] dark:text-white mt-1.5">
                Simulated AI Logic
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-[2rem] p-6 flex flex-col justify-between shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display text-xl font-bold text-[#18241F] dark:text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-reserve-primary dark:text-[#52B788]" />
                Simulated Surplus Forecast
              </h3>
              <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-0.5">
                Uses simulated AI decision logic based on distance, capacity, expiry, and food compatibility.
              </p>
            </div>
            <button
              type="button"
              onClick={onGenerateForecast}
              disabled={forecastLoading}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-60 text-white dark:text-[#52B788] border border-[#52B788]/30 text-xs font-bold transition-colors cursor-pointer w-full sm:w-max"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${forecastLoading ? 'animate-spin' : ''}`} />
              {forecastLoading ? 'Simulating...' : 'Generate 7-Day Forecast'}
            </button>
          </div>

          {safeForecasts.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-[#1B4332]/25 dark:border-stone-700 rounded-xl text-sm text-[#5A6660] dark:text-stone-400">
              No forecast data available.
            </div>
          ) : (
            <>
              <div className="hidden sm:grid grid-cols-7 gap-3 items-end h-44 pt-4 pb-2 border-b border-[#1B4332]/15 dark:border-stone-700">
                {safeForecasts.slice(0, 7).map((f, idx) => {
                  const dateObj = new Date(f.forecast_for_date);
                  const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
                  const dayNum = dateObj.getDate();
                  const meals = Math.round(f.predicted_quantity_meals);
                  const heightPct = Math.max(18, Math.round((meals / maxPredicted) * 100));
                  const isSelected = idx === selectedDayIdx;

                  return (
                    <button
                      key={f.id || idx}
                      type="button"
                      onClick={() => setSelectedDayIdx(idx)}
                      className="flex flex-col items-center h-full justify-end group cursor-pointer focus:outline-none"
                      aria-label={`${dayName} ${dayNum}: ${meals} predicted meals`}
                    >
                      <span
                        className={`text-xs mb-1.5 font-bold ${
                          isSelected
                            ? 'text-reserve-dark dark:text-[#52B788]'
                            : 'text-[#5A6660] dark:text-stone-400 group-hover:text-stone-900 dark:group-hover:text-white'
                        }`}
                      >
                        {meals}
                      </span>
                      <div className="w-full max-w-[44px] h-28 bg-[#DFDBD0] dark:bg-[#0A1A14] rounded-xl border border-[#1B4332]/15 dark:border-stone-700 flex items-end p-1 overflow-hidden">
                        <div
                          className={`w-full rounded-lg transition-all duration-300 ${
                            isSelected
                              ? 'bg-[#52B788] shadow-[0_0_14px_rgba(82,183,136,0.45)]'
                              : 'bg-[#2D6A4F] group-hover:bg-[#52B788]/80'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span
                        className={`text-[11px] mt-2 font-bold ${
                          isSelected ? 'text-[#18241F] dark:text-white' : 'text-[#5A6660] dark:text-stone-400'
                        }`}
                      >
                        {dayName}
                      </span>
                      <span className="text-[10px] text-stone-400 dark:text-stone-500">{dayNum}</span>
                    </button>
                  );
                })}
              </div>

              {/* Mobile simplified chart */}
              <div className="sm:hidden space-y-2 pb-2">
                {safeForecasts.slice(0, 5).map((f, idx) => {
                  const dateObj = new Date(f.forecast_for_date);
                  const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
                  const meals = Math.round(f.predicted_quantity_meals);
                  const widthPct = Math.max(20, Math.round((meals / maxPredicted) * 100));
                  const isSelected = idx === selectedDayIdx;
                  return (
                    <button
                      key={f.id || idx}
                      type="button"
                      onClick={() => setSelectedDayIdx(idx)}
                      className={`w-full min-h-[44px] flex items-center gap-3 p-2.5 rounded-xl border text-left cursor-pointer ${
                        isSelected
                          ? 'bg-[#DCECE1] dark:bg-[#0A1A14] border-[#52B788]'
                          : 'bg-[#E4E0D4] dark:bg-stone-900 border-[#1B4332]/15 dark:border-stone-700'
                      }`}
                    >
                      <span className="text-xs font-bold text-[#18241F] dark:text-white w-9 shrink-0">
                        {dayName}
                      </span>
                      <div className="flex-1 h-2.5 bg-stone-200 dark:bg-stone-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#52B788] rounded-full"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-reserve-dark dark:text-[#52B788] w-14 text-right shrink-0">
                        {meals}m
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-[#5A6660] dark:text-stone-400">
                  Selected:{' '}
                  <span className="text-[#18241F] dark:text-white font-bold">
                    {new Date(activeDay.forecast_for_date).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>{' '}
                  —{' '}
                  <span className="text-reserve-dark dark:text-[#52B788] font-bold">
                    {Math.round(activeDay.predicted_quantity_meals)} meals
                  </span>
                </div>
                <div className="font-bold text-[#B45309] dark:text-reserve-urgency">
                  Est. Savings: ${Math.round((activeDay.predicted_quantity_meals || 40) * 4)}
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Fast Post-Surplus Form + Recent Rescue History */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          id="donor-post"
          className="scroll-mt-20 lg:col-span-7 bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-[2rem] p-6 shadow-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-xl font-bold text-[#18241F] dark:text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-reserve-primary dark:text-[#52B788]" />
                Quick Surplus Posting
              </h3>
              <p className="text-xs text-[#5A6660] dark:text-stone-400">
                Use a kitchen preset or log surplus manually.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="min-h-[44px] px-3 py-2 text-xs font-bold text-reserve-primary dark:text-[#52B788] hover:underline cursor-pointer"
            >
              Open full form →
            </button>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#E4E0D4] dark:bg-[#0A1A14] hover:bg-emerald-50 dark:hover:bg-[#1B4332] border border-[#1B4332]/15 dark:border-stone-700 hover:border-[#52B788]/50 text-xs font-bold text-[#323F38] dark:text-stone-200 transition-colors cursor-pointer"
              >
                + {tpl.label} ({tpl.qty})
              </button>
            ))}
          </div>

          {quickError && (
            <div
              role="alert"
              className="mb-3 p-2.5 rounded-lg bg-[#FBEAE8] dark:bg-red-500/15 border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-200 text-xs"
            >
              {quickError}
            </div>
          )}

          <form onSubmit={handleQuickSubmit} noValidate className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5">
              <label htmlFor="quick-title" className="block text-[11px] font-bold text-[#5A6660] dark:text-stone-400 mb-1">
                Food Item
              </label>
              <input
                id="quick-title"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="e.g. 35 Sourdough Loaves"
                className="w-full bg-[#F5F3EC] dark:bg-[#0A1A14] border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] rounded-xl px-3.5 py-3 text-sm text-[#18241F] dark:text-white placeholder-stone-400"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="quick-type" className="block text-[11px] font-bold text-[#5A6660] dark:text-stone-400 mb-1">
                Category
              </label>
              <select
                id="quick-type"
                value={quickFoodType}
                onChange={(e) => setQuickFoodType(e.target.value)}
                className="w-full bg-[#F5F3EC] dark:bg-[#0A1A14] border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] rounded-xl px-3 py-3 text-sm text-[#18241F] dark:text-white"
              >
                <option value="cooked_meals">Cooked Meals</option>
                <option value="bakery">Bakery</option>
                <option value="produce">Produce</option>
                <option value="packaged">Packaged</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:col-span-4">
              <div>
                <label htmlFor="quick-qty" className="block text-[11px] font-bold text-[#5A6660] dark:text-stone-400 mb-1">
                  Meals
                </label>
                <input
                  id="quick-qty"
                  type="number"
                  min="1"
                  value={quickQty}
                  onChange={(e) => setQuickQty(e.target.value)}
                  className="w-full bg-[#F5F3EC] dark:bg-[#0A1A14] border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] rounded-xl px-3 py-3 text-sm text-[#18241F] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="quick-exp" className="block text-[11px] font-bold text-[#5A6660] dark:text-stone-400 mb-1">
                  Hrs Left
                </label>
                <input
                  id="quick-exp"
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={quickExpiryHrs}
                  onChange={(e) => setQuickExpiryHrs(e.target.value)}
                  className="w-full bg-[#F5F3EC] dark:bg-[#0A1A14] border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] rounded-xl px-3 py-3 text-sm text-[#18241F] dark:text-white"
                />
              </div>
            </div>

            <div className="sm:col-span-12 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className="text-xs text-[#5A6660] dark:text-stone-400 truncate">
                Pickup: {ACTIVE_DONOR_PROFILE.address}
              </span>
              <button
                type="submit"
                disabled={quickPosting}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4 text-[#52B788]" />
                {quickPosting ? 'Posting...' : 'Post Surplus Now'}
              </button>
            </div>
          </form>
        </div>

        {/* Rescue History */}
        <div
          id="donor-history"
          className="scroll-mt-20 lg:col-span-5 bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-[2rem] p-6 shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-xl font-bold text-[#18241F] dark:text-white flex items-center gap-2">
              <History className="w-5 h-5 text-[#B45309] dark:text-reserve-urgency" />
              Rescue History
            </h3>
            <span className="text-xs text-[#5A6660] dark:text-stone-400 font-bold">
              {rescueHistory.length} batches
            </span>
          </div>

          {rescueHistory.length === 0 ? (
            <div className="p-6 text-center rounded-xl border border-dashed border-[#1B4332]/25 dark:border-stone-700 text-xs text-[#5A6660] dark:text-stone-400">
              Completed and allocated rescues appear here.
            </div>
          ) : (
            <div className="space-y-3 max-h-[240px] overflow-y-auto pr-1">
              {rescueHistory.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-3.5 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="font-bold text-sm text-[#18241F] dark:text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-[#5A6660] dark:text-stone-400 truncate">
                        {item.allocated_ngo_name || 'Hope Haven Shelter'} •{' '}
                        <span className="text-reserve-primary dark:text-[#52B788] font-bold">
                          {item.quantity_meals} meals
                        </span>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold ${
                        item.status === 'picked_up'
                          ? 'bg-emerald-100 dark:bg-[#1B4332] text-reserve-dark dark:text-[#52B788] border border-emerald-300 dark:border-[#52B788]/30'
                          : 'bg-amber-100 dark:bg-[#E8A33D]/15 text-amber-800 dark:text-[#E8A33D] border border-amber-300 dark:border-[#E8A33D]/30'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {item.status === 'picked_up'
                        ? `Rescued${item.pickup_duration_min ? ` ${item.pickup_duration_min}m` : ''}`
                        : item.status === 'in_transit'
                        ? 'In Transit'
                        : 'Allocated'}
                    </span>
                  </div>
                  {item.allocation_explanation && (
                    <p className="text-[11px] text-[#3E4C45] dark:text-stone-300 leading-snug">
                      {item.allocation_explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Active Food Listings Grid */}
      <section id="donor-listings" className="scroll-mt-20 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display text-xl font-bold text-reserve-dark dark:text-white flex items-center gap-2">
            <Utensils className="w-5 h-5 text-[#B45309] dark:text-reserve-urgency" />
            Active Food Listings &amp; History
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            {['all', 'open', 'allocated', 'in_transit', 'picked_up'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`min-h-[44px] px-4 py-2 rounded-full text-xs font-bold capitalize transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-[#1B4332] text-white dark:text-[#52B788] border border-[#52B788]/40'
                    : 'bg-[#ECE9DF] dark:bg-stone-800 text-[#3E4C45] dark:text-stone-400 border border-[#1B4332]/15 dark:border-stone-700 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {tab.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-52 bg-[#ECE9DF] dark:bg-stone-800 border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-5 animate-pulse space-y-4"
              >
                <div className="h-5 w-28 bg-stone-200 dark:bg-stone-700 rounded" />
                <div className="h-6 w-3/4 bg-stone-200 dark:bg-stone-700 rounded" />
                <div className="h-12 w-full bg-[#DFDBD0] dark:bg-stone-900 rounded" />
              </div>
            ))}
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="p-10 text-center bg-[#ECE9DF] dark:bg-stone-800 rounded-2xl border border-dashed border-[#1B4332]/25 dark:border-stone-600 space-y-3">
            <Package className="w-10 h-10 text-stone-400 mx-auto" />
            <p className="text-[#18241F] dark:text-white font-bold text-sm">
              No listings match &ldquo;{statusFilter.replace('_', ' ')}&rdquo;.
            </p>
            <div className="flex justify-center gap-3">
              {statusFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#DFDBD0] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 text-[#18241F] dark:text-white text-xs font-bold cursor-pointer"
                >
                  Show All
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B4332] text-white dark:text-[#52B788] text-xs font-bold border border-[#52B788]/40 cursor-pointer"
              >
                Create Listing
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredListings.map((item) => {
              const countdown = formatCountdown(item.minutes_to_expiry);
              const isUrgent = countdown.urgent && item.status === 'open';

              return (
                <article
                  key={item.id}
                  className={`bg-[#ECE9DF] dark:bg-stone-800/90 rounded-2xl border transition-all flex flex-col justify-between shadow-lg ${
                    isUrgent
                      ? 'border-reserve-urgency ring-2 ring-[#E8A33D]/20'
                      : 'border-[#1B4332]/15 dark:border-stone-700'
                  }`}
                >
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                          item.status === 'open'
                            ? 'bg-[#DCECE1] dark:bg-[#1B4332] text-reserve-dark dark:text-[#52B788] border border-emerald-200 dark:border-[#52B788]/30'
                            : item.status === 'allocated'
                            ? 'bg-[#F5E8D0] dark:bg-[#E8A33D]/15 text-amber-800 dark:text-[#E8A33D] border border-amber-200 dark:border-[#E8A33D]/30'
                            : 'bg-[#DFDBD0] dark:bg-stone-900 text-[#3E4C45] dark:text-stone-300 border border-[#1B4332]/15 dark:border-stone-700'
                        }`}
                      >
                        {item.status.replace('_', ' ')}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${
                          isUrgent
                            ? 'bg-amber-100 dark:bg-[#E8A33D]/20 text-amber-900 dark:text-[#E8A33D] border border-amber-300 dark:border-[#E8A33D]/40'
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
                        <span className="uppercase tracking-wider font-semibold text-[#5A6660] dark:text-stone-400">
                          {(item.food_type || 'cooked_meals').replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    {item.description && (
                      <p className="text-xs text-[#3E4C45] dark:text-stone-400 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    <div className="pt-2 border-t border-[#1B4332]/15 dark:border-stone-700 text-xs text-[#5A6660] dark:text-stone-400 space-y-1">
                      <div className="flex items-center gap-1.5 font-medium text-[#323F38] dark:text-stone-200">
                        <Building className="w-3.5 h-3.5 text-reserve-primary dark:text-[#52B788] shrink-0" />
                        <span className="truncate">{item.donor_name || activeOrgName}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span className="truncate">{item.pickup_address}</span>
                      </div>
                      {(item.allocation_score || item.handover_code || item.storage_temp || (item.allergens && item.allergens.length > 0)) && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] font-bold">
                          {item.allocation_score && (
                            <AIScoreBadge
                              label={`${item.allocation_score}% AI Match`}
                              align="left"
                              className="px-2.5 py-1 rounded-md bg-[#DCECE1] dark:bg-[#1B4332] text-reserve-dark dark:text-[#52B788] border-emerald-200 dark:border-[#52B788]/30 text-[10px]"
                            />
                          )}
                          {item.handover_code && (
                            <span className="px-2 py-0.5 rounded bg-[#DCECE1] dark:bg-[#1B4332] text-[#1B4332] dark:text-[#52B788]">
                              Code: {item.handover_code}
                            </span>
                          )}
                          {item.storage_temp && (
                            <span className="px-2 py-0.5 rounded bg-[#DFDBD0] dark:bg-stone-900 text-[#3E4C45] dark:text-stone-300">
                              {formatStorageTempLabel(item.storage_temp)}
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
                  </div>

                  <div className="px-5 py-3.5 bg-[#E4E0D4] dark:bg-[#0A1A14] border-t border-[#1B4332]/15 dark:border-stone-700 rounded-b-2xl flex items-center justify-between gap-2">
                    {item.status === 'open' ? (
                      <button
                        type="button"
                        onClick={() => onAutoAllocate(item.id)}
                        className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-white dark:text-[#52B788] border border-[#52B788]/30 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5" /> Run AI Shelter Match
                      </button>
                    ) : (
                      <div className="w-full flex items-center justify-between text-xs">
                        <span className="text-[#5A6660] dark:text-stone-400 truncate">
                          {item.allocated_ngo_name || 'Assigned Shelter'}
                        </span>
                        <span className="font-bold uppercase text-reserve-primary dark:text-[#52B788]">
                          {item.status.replace('_', ' ')}
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
