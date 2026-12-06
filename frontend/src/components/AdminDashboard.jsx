import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Database,
  Activity,
  UserCheck,
  UserX,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  Truck,
  Clock,
  RotateCcw,
} from 'lucide-react';
import {
  WEEKLY_IMPACT_ANALYTICS,
  CATEGORY_BREAKDOWN,
} from '../data/adminMockData';

function formatAuditTime(rawIso) {
  if (!rawIso) return 'Recent';
  const str = String(rawIso);
  const normalized = /Z|[+-]\d\d:?\d\d$/.test(str) ? str : `${str}Z`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function AdminDashboard({
  listings,
  loading = false,
  isDemoMode = false,
  partners,
  onPartnerDecision,
  disputes,
  onUpdateDispute,
  onAutoAllocate,
  onUpdateStatus,
  onResetDemo,
  formatCountdown,
  auditLogs = [],
}) {
  const [partnerFilter, setPartnerFilter] = useState('all');
  const [showResetModal, setShowResetModal] = useState(false);

  const stats = useMemo(() => {
    const rescuedFromListings = listings
      .filter((l) => l.status === 'picked_up')
      .reduce((sum, l) => sum + (l.quantity_meals || 0), 0);
    const openCount = listings.filter((l) => l.status === 'open').length;
    return {
      total_food_rescued: 14735 + rescuedFromListings,
      active_listings: openCount,
      system_health: '99.9% SLA',
    };
  }, [listings]);

  const activeRescues = listings.filter(
    (l) => l.status === 'open' || l.status === 'allocated' || l.status === 'in_transit'
  );
  const pendingCount = partners.filter((p) => p.status === 'pending').length;
  const openDisputeCount = disputes.filter((d) => d.status !== 'resolved').length;
  const maxWeekly = Math.max(...WEEKLY_IMPACT_ANALYTICS.map((w) => w.rescued));

  const filteredPartners =
    partnerFilter === 'all'
      ? partners
      : partners.filter((p) => p.status === partnerFilter);

  const handleConfirmReset = () => {
    setShowResetModal(false);
    if (onResetDemo) {
      onResetDemo();
    }
  };

  return (
    <div className="space-y-8">
      {/* DEMO CONTROL STRIP (only visible in Interactive Demo mode) */}
      {isDemoMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-800 rounded-2xl px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-[#DCECE1] dark:bg-[#1B4332] text-[#1B4332] dark:text-[#52B788] text-[10px] font-bold uppercase tracking-wider">
              Interactive Demo • Simulated local data
            </span>
            <span className="text-[#5A6660] dark:text-stone-400">
              Metrics update from local session rescue actions.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E4E0D4] dark:bg-stone-800 hover:bg-amber-100 dark:hover:bg-[#E8A33D]/20 border border-[#1B4332]/20 dark:border-[#E8A33D]/40 text-[#18241F] dark:text-[#E8A33D] font-bold text-xs transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
        </div>
      )}

      {showResetModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-demo-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        >
          <div className="w-full max-w-md bg-[#F4F2EC] dark:bg-[#0A1A14] border border-[#1B4332]/25 dark:border-stone-700 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-[#E8A33D]/20 border border-amber-300 dark:border-[#E8A33D]/40 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5 text-amber-800 dark:text-[#E8A33D]" />
              </div>
              <div>
                <h3
                  id="reset-demo-title"
                  className="font-display font-bold text-lg text-[#18241F] dark:text-white"
                >
                  Reset presentation demo data?
                </h3>
                <p className="text-xs text-[#5A6660] dark:text-stone-300 mt-1 leading-relaxed">
                  This restores all sample surplus listings, shelter capacity (150 meals), partner
                  approvals, disputes, and rescue history back to the initial presentation state.
                </p>
              </div>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E4E0D4] dark:bg-stone-800 border border-[#1B4332]/20 dark:border-stone-700 text-xs font-bold text-[#18241F] dark:text-stone-200 hover:bg-[#DDD8C8] dark:hover:bg-stone-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 text-xs font-bold text-white cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. PLATFORM METRICS */}
      <section id="admin-metrics" className="scroll-mt-20 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#ECE9DF] dark:bg-stone-800/90 rounded-2xl border border-[#1B4332]/15 dark:border-stone-700 p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 leading-tight">
              Meals Rescued
            </span>
            <Activity className="w-4 h-4 text-reserve-primary dark:text-[#52B788] shrink-0" />
          </div>
          <div className="text-2xl sm:text-3xl font-display font-black text-[#18241F] dark:text-white tabular-nums">
            {stats.total_food_rescued.toLocaleString()}
          </div>
          <p className="text-xs text-reserve-primary dark:text-[#52B788] mt-1 font-semibold">
            Platform cumulative
          </p>
        </div>

        <div className="bg-[#ECE9DF] dark:bg-stone-800/90 rounded-2xl border border-[#1B4332]/15 dark:border-stone-700 p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 leading-tight">
              Active Rescues
            </span>
            <Truck className="w-4 h-4 text-[#B45309] dark:text-reserve-urgency shrink-0" />
          </div>
          <div className="text-2xl sm:text-3xl font-display font-black text-[#18241F] dark:text-white tabular-nums">
            {activeRescues.length}
          </div>
          <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-1">Open &amp; in-transit</p>
        </div>

        <div className="bg-[#ECE9DF] dark:bg-stone-800/90 rounded-2xl border border-[#1B4332]/15 dark:border-stone-700 p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 leading-tight">
              Pending Approvals
            </span>
            <UserCheck className="w-4 h-4 text-reserve-primary dark:text-[#52B788] shrink-0" />
          </div>
          <div className="text-2xl sm:text-3xl font-display font-black text-[#18241F] dark:text-white tabular-nums">
            {pendingCount}
          </div>
          <p className="text-xs text-[#B45309] dark:text-reserve-urgency mt-1 font-semibold">
            {openDisputeCount} active disputes
          </p>
        </div>

        <div className="bg-[#ECE9DF] dark:bg-stone-800/90 rounded-2xl border border-[#1B4332]/15 dark:border-stone-700 p-4 sm:p-5 shadow-lg">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 leading-tight">
              System Health
            </span>
            <ShieldCheck className="w-4 h-4 text-reserve-primary dark:text-[#52B788] shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-bold uppercase tracking-wider text-reserve-dark dark:text-[#52B788] mt-1">
            {stats.system_health}
          </div>
          <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-1">
            {stats.active_listings} {stats.active_listings === 1 ? 'open batch' : 'open batches'}
          </p>
        </div>
      </section>

      {/* 2. USER APPROVAL & MODERATION */}
      <section
        id="admin-approvals"
        className="scroll-mt-20 bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-[2rem] p-6 space-y-4 shadow-xl"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#18241F] dark:text-white flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-reserve-primary dark:text-[#52B788]" />
              User Approval &amp; Moderation
            </h2>
            <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-0.5">
              Approve or suspend Donor kitchens and NGO shelters before dispatch access.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
            {['all', 'pending', 'approved', 'suspended'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setPartnerFilter(f)}
                className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-bold capitalize cursor-pointer ${
                  partnerFilter === f
                    ? 'bg-[#1B4332] text-white dark:text-[#52B788] border border-[#52B788]/40'
                    : 'bg-[#DFDBD0] dark:bg-[#0A1A14] text-[#3E4C45] dark:text-stone-400 border border-[#1B4332]/15 dark:border-stone-700'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPartners.map((partner) => (
            <div
              key={partner.id}
              className="bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display font-bold text-base text-[#18241F] dark:text-white">
                      {partner.name}
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-200 dark:bg-stone-800 text-[#323F38] dark:text-stone-300">
                      {partner.orgType}
                    </span>
                  </div>
                  <div className="text-xs text-[#5A6660] dark:text-stone-400 mt-1">
                    ID: {partner.registrationId} • {partner.submittedAt}
                  </div>
                  <div className="text-xs text-[#3E4C45] dark:text-stone-400 mt-0.5">
                    {partner.address}
                  </div>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold shrink-0 ${
                    partner.status === 'approved'
                      ? 'bg-emerald-100 dark:bg-[#1B4332] text-reserve-dark dark:text-[#52B788] border border-emerald-300 dark:border-[#52B788]/30'
                      : partner.status === 'pending'
                      ? 'bg-amber-100 dark:bg-[#E8A33D]/15 text-amber-800 dark:text-[#E8A33D] border border-amber-300 dark:border-[#E8A33D]/30'
                      : 'bg-red-100 dark:bg-red-500/15 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-500/30'
                  }`}
                >
                  {partner.status}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-[#1B4332]/15 dark:border-stone-800">
                <span className="text-[11px] text-[#5A6660] dark:text-stone-400">
                  Cap: {partner.capacityMeals} meals • {partner.coldStorage ? 'Cold Storage' : 'Ambient'}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {partner.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => onPartnerDecision(partner.id, 'approved')}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 text-white dark:text-[#52B788] text-xs font-bold cursor-pointer"
                    >
                      Approve
                    </button>
                  )}
                  {partner.status !== 'suspended' && (
                    <button
                      type="button"
                      onClick={() => onPartnerDecision(partner.id, 'suspended')}
                      className="min-h-[44px] inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#ECE9DF] dark:bg-stone-800 hover:bg-red-50 dark:hover:bg-red-500/20 text-[#323F38] dark:text-stone-300 hover:text-red-700 dark:hover:text-red-300 border border-[#1B4332]/25 dark:border-stone-700 text-xs font-bold cursor-pointer"
                    >
                      <UserX className="w-3.5 h-3.5" /> Suspend
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. ACTIVE RESCUE MONITORING */}
      <section
        id="admin-monitoring"
        className="scroll-mt-20 bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-[2rem] p-6 space-y-4 shadow-xl"
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#18241F] dark:text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-[#B45309] dark:text-reserve-urgency" />
              Active Rescue Monitoring
            </h2>
            <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-0.5">
              Simulated operational overview across sample kitchens and shelters.
            </p>
          </div>
          <span className="text-xs font-bold text-reserve-primary dark:text-[#52B788]">
            {activeRescues.length} active batches
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#5A6660] dark:text-stone-400">
            Loading telemetry...
          </div>
        ) : activeRescues.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5A6660] dark:text-stone-400 border border-dashed border-[#1B4332]/25 dark:border-stone-700 rounded-xl">
            No active open or allocated rescues.
          </div>
        ) : (
          <div className="space-y-3">
            {activeRescues.map((item) => {
              const countdown = formatCountdown(item.minutes_to_expiry);
              return (
                <div
                  key={item.id}
                  className="bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold ${
                          item.status === 'open'
                            ? 'bg-emerald-100 dark:bg-[#1B4332] text-reserve-dark dark:text-[#52B788]'
                            : 'bg-amber-100 dark:bg-[#E8A33D]/20 text-amber-800 dark:text-[#E8A33D]'
                        }`}
                      >
                        {item.status === 'in_transit' ? 'in transit' : item.status}
                      </span>
                      <span className="font-bold text-sm text-[#18241F] dark:text-white truncate">
                        {item.title}
                      </span>
                    </div>
                    <div className="text-xs text-[#5A6660] dark:text-stone-400">
                      {item.donor_name || 'Verified Kitchen'} •{' '}
                      <span className="text-reserve-primary dark:text-[#52B788] font-bold">
                        {item.quantity_meals} meals
                      </span>
                      {item.allocated_ngo_name ? ` → ${item.allocated_ngo_name}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 dark:text-[#E8A33D]">
                      <Clock className="w-3.5 h-3.5" />
                      {countdown.text}
                    </span>
                    {item.status === 'open' ? (
                      <button
                        type="button"
                        onClick={() => onAutoAllocate(item.id)}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 text-white dark:text-[#52B788] text-xs font-bold cursor-pointer"
                      >
                        Auto-Dispatch
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(item.id, 'picked_up')}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#ECE9DF] dark:bg-stone-800 hover:bg-emerald-50 dark:hover:bg-[#1B4332] border border-emerald-400 dark:border-[#52B788]/40 text-reserve-dark dark:text-[#52B788] text-xs font-bold cursor-pointer"
                      >
                        Force Confirm Pickup
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. DISPUTE MANAGEMENT + 5. SYSTEM IMPACT ANALYTICS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          id="admin-disputes"
          className="scroll-mt-20 lg:col-span-6 bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-[2rem] p-6 space-y-4 shadow-xl"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#18241F] dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#B45309] dark:text-reserve-urgency" />
              Dispute &amp; Issue Management
            </h2>
            <span className="text-xs font-bold text-[#B45309] dark:text-reserve-urgency">{openDisputeCount} active</span>
          </div>

          <div className="space-y-3">
            {disputes.map((dsp) => (
              <div
                key={dsp.id}
                className="bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-[#5A6660] dark:text-stone-400">
                      {dsp.id} • {dsp.reportedAt}
                    </span>
                    <h3 className="font-bold text-sm text-[#18241F] dark:text-white mt-0.5">
                      {dsp.title}
                    </h3>
                    <div className="text-xs text-[#5A6660] dark:text-stone-400">{dsp.parties}</div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold shrink-0 ${
                      dsp.status === 'resolved'
                        ? 'bg-emerald-100 dark:bg-[#1B4332] text-reserve-dark dark:text-[#52B788]'
                        : dsp.status === 'investigating'
                        ? 'bg-amber-100 dark:bg-[#E8A33D]/20 text-amber-800 dark:text-[#E8A33D]'
                        : 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300'
                    }`}
                  >
                    {dsp.status}
                  </span>
                </div>

                <p className="text-xs text-[#3E4C45] dark:text-stone-300 leading-relaxed">
                  {dsp.summary}
                </p>

                {dsp.status !== 'resolved' && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onUpdateDispute(dsp.id, 'resolved')}
                      className="min-h-[44px] inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 text-white dark:text-[#52B788] text-xs font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolve Issue
                    </button>
                    {dsp.status !== 'investigating' && (
                      <button
                        type="button"
                        onClick={() => onUpdateDispute(dsp.id, 'investigating')}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#ECE9DF] dark:bg-stone-800 border border-[#1B4332]/25 dark:border-stone-700 text-xs font-bold text-[#323F38] dark:text-stone-300 cursor-pointer"
                      >
                        Investigate
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div
          id="admin-analytics"
          className="scroll-mt-20 lg:col-span-6 bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-[2rem] p-6 space-y-5 shadow-xl"
        >
          <div>
            <h2 className="font-display text-xl font-bold text-[#18241F] dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-reserve-primary dark:text-[#52B788]" />
              System-Wide Impact Analytics
            </h2>
            <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-0.5">
              Weekly rescued meal volume across all verified kitchens and NGOs.
            </p>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-2 pb-2 border-b border-[#1B4332]/15 dark:border-stone-700">
            {WEEKLY_IMPACT_ANALYTICS.map((w) => {
              const hPct = Math.max(16, Math.round((w.rescued / maxWeekly) * 100));
              return (
                <div key={w.day} className="flex flex-col items-center h-full justify-end">
                  <span className="text-[10px] font-bold text-reserve-primary dark:text-[#52B788] mb-1">
                    {w.rescued}
                  </span>
                  <div className="w-full max-w-[34px] h-24 bg-[#DFDBD0] dark:bg-[#0A1A14] rounded-lg border border-[#1B4332]/15 dark:border-stone-700 flex items-end p-1">
                    <div
                      className="w-full rounded bg-[#52B788]"
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#5A6660] dark:text-stone-400 mt-1.5 font-bold">
                    {w.day}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400">
              Surplus Mix by Food Category
            </div>
            {CATEGORY_BREAKDOWN.map((cat) => (
              <div key={cat.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#18241F] dark:text-white font-semibold">{cat.label}</span>
                  <span className="text-[#5A6660] dark:text-stone-400 font-bold">
                    {cat.meals} meals ({cat.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-stone-200 dark:bg-[#0A1A14] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#52B788] rounded-full"
                    style={{ width: `${cat.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. AUDIT TRAIL */}
      <section
        id="admin-audit"
        className="scroll-mt-20 bg-[#ECE9DF] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-[2rem] p-6 space-y-4 shadow-xl"
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#18241F] dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-reserve-primary dark:text-[#52B788]" />
              Governance &amp; Action Audit Log
            </h2>
            <p className="text-xs text-[#5A6660] dark:text-stone-400 mt-0.5">
              Immutable timeline of partner verifications, allocations, and pickup handovers.
            </p>
          </div>
          <span className="text-[11px] px-3 py-1 rounded-full bg-[#DCECE1] dark:bg-[#1B4332] text-[#1B4332] dark:text-[#52B788] font-bold">
            {isDemoMode ? 'Interactive Demo • Simulated local data' : 'Audit Log • Authenticated'}
          </span>
        </div>

        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {auditLogs.slice(0, 12).map((entry) => (
            <div
              key={entry.id}
              className="bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="font-bold text-[#18241F] dark:text-white">
                  {entry.action.replace(/_/g, ' ').toUpperCase()}{' '}
                  <span className="font-normal text-[#5A6660] dark:text-stone-400">
                    • {entry.actor_email || 'system'} ({entry.actor_role || 'ops'})
                  </span>
                </div>
                <p className="text-[#3E4C45] dark:text-stone-300 truncate">{entry.detail}</p>
              </div>
              <span className="text-[11px] text-[#5A6660] dark:text-stone-400 shrink-0 tabular-nums">
                {formatAuditTime(entry.created_at)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
