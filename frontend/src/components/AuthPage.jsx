import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { DEMO_USERS } from '../utils/demoStore';

const DEMO_ROLE_CARDS = [
  {
    id: 'donor',
    title: 'Donor / Kitchen Demo',
    org: DEMO_USERS.donor.organization,
    detail: 'Predict daily surplus, post batches in seconds, and run AI shelter matching.',
    cta: 'Open Donor Console',
    icon: Utensils,
    badgeClass:
      'bg-[#DCECE1] dark:bg-[#1B4332] text-[#1B4332] dark:text-[#74C69D] border-[#2D6A4F]/30 dark:border-[#52B788]/40',
    btnClass:
      'bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F4F2EC] border-[#2D6A4F] dark:border-[#52B788]/50',
  },
  {
    id: 'ngo',
    title: 'NGO / Shelter Demo',
    org: DEMO_USERS.ngo.organization,
    detail: 'Inspect weighted AI matches, adjust shelter capacity, dispatch pickup, and confirm receipt.',
    cta: 'Open NGO Dispatch',
    icon: HeartHandshake,
    badgeClass:
      'bg-[#F5E8D0] dark:bg-[#E8A33D]/15 text-[#B45309] dark:text-[#E8A33D] border-[#B45309]/30 dark:border-[#E8A33D]/40',
    btnClass:
      'bg-[#E8A33D] hover:bg-[#d9932e] text-[#07130E] border-[#E8A33D]',
  },
  {
    id: 'admin',
    title: 'Platform Admin Demo',
    org: DEMO_USERS.admin.organization,
    detail: 'Approve or suspend partners, monitor active rescues, resolve disputes, and reset demo data.',
    cta: 'Open Admin Console',
    icon: ShieldCheck,
    badgeClass:
      'bg-[#E4E0D4] dark:bg-stone-800 text-[#18241F] dark:text-stone-200 border-[#1B4332]/20 dark:border-stone-700',
    btnClass:
      'bg-[#18241F] dark:bg-white hover:opacity-95 text-[#F4F2EC] dark:text-stone-900 border-[#18241F] dark:border-white',
  },
];

export default function AuthPage({
  initialRole = 'donor',
  onSelectDemoRole,
  onCustomDemoEntry,
  onCancel,
}) {
  const [customRole, setCustomRole] = useState(
    initialRole === 'ngo' ? 'ngo' : 'donor'
  );
  const [contactName, setContactName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgCode, setOrgCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!contactName.trim() || !orgName.trim()) {
      setErrorMsg('Please enter both your contact name and organization name to start a custom demo session.');
      return;
    }

    onCustomDemoEntry({
      id: `custom-${customRole}`,
      role: customRole,
      name: contactName.trim(),
      organization: orgName.trim(),
      email: `${contactName.trim().toLowerCase().replace(/\s+/g, '.')}@demo.reserve.local`,
      registrationNumber: customRole === 'ngo' ? orgCode.trim() || 'NGO-DEMO-2026' : null,
      verified: true,
      totalCapacityMeals: customRole === 'ngo' ? 150 : null,
      provider: 'Demo Access (Custom)',
      isDemo: true,
    });
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F2EC] dark:bg-stone-900 text-[#18241F] dark:text-stone-100 flex flex-col justify-center pt-10 pb-28 sm:pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl w-full mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#3E4C45] hover:text-[#1B4332] dark:text-stone-300 dark:hover:text-white bg-[#ECE9DF] dark:bg-stone-800/80 px-4 py-2.5 min-h-[44px] rounded-full border border-[#1B4332]/20 dark:border-stone-700 transition-colors cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Back to ReServe Home
          </button>

          <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/20 dark:border-[#52B788]/30 text-[11px] font-bold text-[#1B4332] dark:text-[#74C69D]">
            <Sparkles className="w-3.5 h-3.5 text-[#B45309] dark:text-[#E8A33D]" />
            Presentation Demo • Simulated local data
          </span>
        </div>

        {/* Main Demo Access Role Chooser */}
        <div className="bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/20 dark:border-[#52B788]/30 rounded-[2rem] p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="space-y-2 border-b border-[#1B4332]/15 dark:border-stone-800 pb-5">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#2D6A4F] dark:text-[#52B788]">
              Demo Access
            </span>
            <h1 className="text-2xl sm:text-3xl font-display font-black text-[#18241F] dark:text-white">
              Choose a ReServe Role Console
            </h1>
            <p className="text-xs sm:text-sm text-[#495750] dark:text-stone-400 max-w-2xl">
              Every action persists locally during your browser session and updates metrics, queues, capacity, and audit logs across all dashboards.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DEMO_ROLE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.id}
                  className="bg-[#E4E0D4] dark:bg-stone-900/90 border border-[#1B4332]/15 dark:border-stone-800 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${card.badgeClass}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {card.org}
                    </span>
                    <h2 className="font-display font-black text-lg text-[#18241F] dark:text-white">
                      {card.title}
                    </h2>
                    <p className="text-xs text-[#495750] dark:text-stone-400 leading-relaxed">
                      {card.detail}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectDemoRole(card.id)}
                    className={`w-full min-h-[44px] px-4 py-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm ${card.btnClass}`}
                  >
                    {card.cta}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Optional Custom Organization Session Form */}
          <div className="pt-5 border-t border-[#1B4332]/15 dark:border-stone-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788]" />
                <h2 className="text-sm font-bold text-[#18241F] dark:text-white">
                  Or preview with a custom Kitchen / NGO name
                </h2>
              </div>
              <span className="text-[11px] text-[#5A6660] dark:text-stone-400">
                Session-only local demo profile
              </span>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#FBEAE8] dark:bg-red-500/15 border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-200 text-xs font-medium"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCustomSubmit} noValidate className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-3">
                <label htmlFor="demo-role-select" className="block text-[11px] font-bold text-[#5A6660] dark:text-stone-400 mb-1">
                  Role
                </label>
                <select
                  id="demo-role-select"
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-[#07130E] border border-[#1B4332]/25 dark:border-stone-700 rounded-xl px-3 py-2.5 text-sm text-[#18241F] dark:text-white"
                >
                  <option value="donor">Donor / Kitchen</option>
                  <option value="ngo">NGO / Shelter</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="demo-contact-name" className="block text-[11px] font-bold text-[#5A6660] dark:text-stone-400 mb-1">
                  Your Name *
                </label>
                <input
                  id="demo-contact-name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="e.g. Riya Kapoor"
                  className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-[#07130E] border border-[#1B4332]/25 dark:border-stone-700 rounded-xl px-3.5 py-2.5 text-sm text-[#18241F] dark:text-white placeholder-[#7A8680]"
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="demo-org-name" className="block text-[11px] font-bold text-[#5A6660] dark:text-stone-400 mb-1">
                  Organization *
                </label>
                <input
                  id="demo-org-name"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder={customRole === 'ngo' ? 'City Relief Shelter' : 'Bistro Kitchen'}
                  className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-[#07130E] border border-[#1B4332]/25 dark:border-stone-700 rounded-xl px-3.5 py-2.5 text-sm text-[#18241F] dark:text-white placeholder-[#7A8680]"
                />
              </div>

              <div className="sm:col-span-3 flex flex-col justify-end">
                <button
                  type="submit"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#52B788]" />
                  Launch Custom Demo
                </button>
              </div>

              {customRole === 'ngo' && (
                <div className="sm:col-span-12">
                  <label htmlFor="demo-org-reg" className="block text-[11px] font-bold text-[#5A6660] dark:text-stone-400 mb-1">
                    Shelter Registration ID (optional)
                  </label>
                  <input
                    id="demo-org-reg"
                    value={orgCode}
                    onChange={(e) => setOrgCode(e.target.value)}
                    placeholder="e.g. NGO-2026-4410"
                    className="w-full sm:max-w-xs min-h-[44px] bg-[#F5F3EC] dark:bg-[#07130E] border border-[#1B4332]/25 dark:border-stone-700 rounded-xl px-3.5 py-2.5 text-sm text-[#18241F] dark:text-white placeholder-[#7A8680]"
                  />
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
