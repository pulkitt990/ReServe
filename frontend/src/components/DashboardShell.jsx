import React from 'react';
import {
  TrendingUp,
  Plus,
  Utensils,
  History,
  Sparkles,
  MapPin,
  HeartHandshake,
  CheckCircle2,
  Activity,
  UserCheck,
  AlertTriangle,
  BarChart3,
  Home,
  User,
} from 'lucide-react';

const SIDEBAR_SECTIONS = {
  donor: [
    { id: 'donor-forecast', label: 'AI Forecast', icon: TrendingUp },
    { id: 'donor-post', label: 'Quick Post', icon: Plus },
    { id: 'donor-listings', label: 'Active Listings', icon: Utensils },
    { id: 'donor-history', label: 'Rescue History', icon: History },
  ],
  ngo: [
    { id: 'ngo-match', label: 'AI Rescue Match', icon: Sparkles },
    { id: 'ngo-map', label: 'Rescue Map', icon: MapPin },
    { id: 'ngo-queue', label: 'Priority Queue', icon: HeartHandshake },
    { id: 'ngo-confirmed', label: 'Confirmations', icon: CheckCircle2 },
  ],
  admin: [
    { id: 'admin-metrics', label: 'Metrics', icon: Activity },
    { id: 'admin-approvals', label: 'Approvals', icon: UserCheck },
    { id: 'admin-monitoring', label: 'Monitoring', icon: HeartHandshake },
    { id: 'admin-disputes', label: 'Disputes', icon: AlertTriangle },
    { id: 'admin-analytics', label: 'Analytics', icon: BarChart3 },
  ],
};

function scrollToSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const offset = window.innerWidth < 1024 ? 82 : 24;
  const top = el.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}

export default function DashboardShell({
  persona,
  setActivePersona,
  currentUser,
  isDemoMode = false,
  onOpenAuth,
  onEnterDemoRole,
  onLogout,
  title,
  subtitle,
  actionSlot,
  children,
}) {
  const sections = SIDEBAR_SECTIONS[persona] || [];
  const mobileTabs = sections.slice(0, 3);

  return (
    <div className="min-h-screen bg-[#F4F2EC]/90 dark:bg-stone-900 text-[#18241F] dark:text-stone-100">
      <div className="max-w-[1440px] mx-auto flex">
        {/* Desktop Side Navigation */}
        <aside
          aria-label="Dashboard sidebar"
          className="hidden lg:flex lg:flex-col lg:justify-between w-64 shrink-0 border-r border-[#1B4332]/15 dark:border-stone-800 bg-[#ECE9DF] dark:bg-[#0A1A14]/75 min-h-screen sticky top-0 self-start p-6"
        >
          <div className="space-y-6">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#B45309] dark:text-reserve-urgency mb-2">
                {persona.toUpperCase()} CONSOLE
              </div>
              <div className="bg-[#E4E0D4] dark:bg-stone-800/90 border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-3.5 shadow-sm">
                <div className="font-display font-bold text-sm text-[#1B4332] dark:text-white truncate">
                  {currentUser?.organization || 'ReServe Partner'}
                </div>
                <div className="text-[11px] text-[#495750] dark:text-stone-400 mt-0.5 truncate">
                  {currentUser?.email || 'Authenticated Session'}
                </div>
              </div>
            </div>

            <nav className="space-y-1" aria-label="Dashboard sections">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#5A6660] dark:text-stone-400 px-2 pb-1">
                Sections
              </div>
              {sections.map((sec) => {
                const Icon = sec.icon;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-[#3E4C45] dark:text-stone-300 hover:text-[#1B4332] dark:hover:text-white hover:bg-[#E4E0D4] dark:hover:bg-stone-800 border border-transparent hover:border-[#1B4332]/15 dark:hover:border-stone-700 transition-colors text-left cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788] shrink-0" />
                    {sec.label}
                  </button>
                );
              })}
            </nav>

            {isDemoMode && (
              <div className="space-y-2 pt-4 border-t border-[#1B4332]/15 dark:border-stone-800">
                <div className="p-3 rounded-xl bg-[#F5E8D0]/70 dark:bg-[#18140E] border border-[#B45309]/25 dark:border-[#E8A33D]/30 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#B45309] dark:text-[#E8A33D]">
                    Interactive Demo Switcher
                  </div>
                  <div className="space-y-1.5">
                    {[
                      { id: 'donor', label: 'Donor Workspace' },
                      { id: 'ngo', label: 'NGO Dispatch' },
                      { id: 'admin', label: 'Admin Telemetry' },
                    ].map((demoRole) => (
                      <button
                        key={demoRole.id}
                        type="button"
                        onClick={() => onEnterDemoRole(demoRole.id)}
                        className={`w-full min-h-[44px] flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          persona === demoRole.id
                            ? 'bg-[#1B4332] text-[#F4F2EC] border-[#2D6A4F] dark:border-[#52B788]'
                            : 'bg-[#F4F2EC] dark:bg-[#0A1A14] text-[#18241F] dark:text-stone-200 border-[#1B4332]/15 dark:border-stone-700 hover:border-[#2D6A4F] dark:hover:border-[#52B788]'
                        }`}
                      >
                        <span>{demoRole.label}</span>
                        {persona === demoRole.id && <span className="w-1.5 h-1.5 rounded-full bg-[#52B788]" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#1B4332]/15 dark:border-stone-800 space-y-2">
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#2D6A4F] dark:border-[#52B788]/40 text-[#F4F2EC] text-xs font-bold cursor-pointer"
              >
                {isDemoMode ? 'Exit Demo Mode' : 'Sign Out'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActivePersona('landing')}
              className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#E4E0D4] dark:bg-stone-800 border border-[#1B4332]/15 dark:border-stone-700 text-xs font-bold text-[#3E4C45] dark:text-stone-300 hover:text-[#18241F] dark:hover:text-white cursor-pointer"
            >
              ← Back to Home Screen
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 pt-6 sm:pt-8 lg:pt-12 px-4 sm:px-8 lg:px-12 pb-28 lg:pb-20 max-w-6xl mx-auto">
          <div className="mb-5 pr-14 lg:pr-0 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setActivePersona('landing')}
              className="min-h-[44px] inline-flex items-center text-xs sm:text-sm font-bold text-[#3E4C45] hover:text-[#1B4332] dark:text-stone-300 dark:hover:text-white transition-colors bg-[#ECE9DF] dark:bg-stone-800/80 px-4 py-2.5 rounded-full border border-[#1B4332]/20 dark:border-stone-700 w-max cursor-pointer shadow-sm"
            >
              <span className="mr-2">←</span> Back to Home Screen
            </button>

            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#DCECE1] dark:bg-[#0A1A14] border border-[#2D6A4F]/30 dark:border-[#52B788]/35 text-[11px] font-bold text-[#1B4332] dark:text-[#74C69D]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#52B788]" />
              {isDemoMode ? 'Interactive Demo • Simulated local data' : 'Authenticated Workspace'}
            </span>
          </div>

          <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pr-0 lg:pr-14">
            <div>
              <h1 className="text-3xl sm:text-4xl font-display font-black text-[#1B4332] dark:text-reserve-light">
                {title}
              </h1>
              <p className="text-[#495750] dark:text-stone-400 mt-1.5 text-sm sm:text-base">
                {subtitle}
              </p>
            </div>
            {actionSlot && <div className="shrink-0 flex flex-wrap gap-2">{actionSlot}</div>}
          </div>

          {children}

          <footer className="mt-12 pt-5 border-t border-[#1B4332]/15 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A6660] dark:text-stone-400">
            <span>
              {isDemoMode ? 'Interactive Demo • Simulated local data' : 'ReServe Food Rescue Network'}
            </span>
            <span className="font-semibold text-[#1B4332] dark:text-[#52B788]">ReServe Surplus Rescue</span>
          </footer>
        </div>
      </div>

      {/* Dedicated Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 inset-x-0 z-50 lg:hidden bg-[#ECE9DF] dark:bg-[#0A1A14]/95 border-t border-[#1B4332]/20 dark:border-stone-700 px-2 py-1.5 shadow-[0_-6px_20px_-8px_rgba(27,67,50,0.16)]"
      >
        <div className="grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => setActivePersona('landing')}
            className="flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[10px] font-bold text-[#3E4C45] dark:text-stone-300 cursor-pointer"
          >
            <Home className="w-4 h-4 mb-1 text-[#2D6A4F] dark:text-[#52B788]" />
            Home
          </button>

          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => scrollToSection(tab.id)}
                className="flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[10px] font-bold text-[#18241F] dark:text-stone-200 cursor-pointer"
              >
                <Icon className="w-4 h-4 mb-1 text-[#2D6A4F] dark:text-[#52B788]" />
                <span className="truncate max-w-[66px]">{tab.label.split(' ').pop()}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => (isDemoMode && onLogout ? onLogout() : onOpenAuth('login', persona))}
            className="flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[10px] font-bold text-[#3E4C45] dark:text-stone-300 cursor-pointer"
          >
            <User className="w-4 h-4 mb-1 text-[#B45309] dark:text-reserve-urgency" />
            {isDemoMode ? 'Exit' : 'Account'}
          </button>
        </div>
      </nav>
    </div>
  );
}
