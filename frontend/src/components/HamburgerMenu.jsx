import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { setThemePreference, useIsDarkMode } from '../utils/theme';

export default function HamburgerMenu({
  setActivePersona,
  activePersona,
  currentUser,
  isDemoMode = false,
  onOpenAuth,
  onSelectDemoRole,
  onResetDemo,
  onLogout,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [showDemoOptions, setShowDemoOptions] = useState(false);
  const isDark = useIsDarkMode();

  useEffect(() => {
    if (activePersona === 'auth') {
      const id = setTimeout(() => setIsOpen(false), 0);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [activePersona]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen]);

  const handleGo = (persona) => {
    setActivePersona(persona);
    setIsOpen(false);
  };

  if (activePersona === 'auth') {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open navigation menu"
        className="fixed top-6 right-6 z-50 w-12 h-12 bg-[#ECE9DF] dark:bg-stone-800/85 rounded-full shadow-[0_8px_24px_-6px_rgba(27,67,50,0.22)] flex flex-col items-center justify-center gap-1.5 border border-[#1B4332]/20 dark:border-stone-700 hover:scale-105 transition-transform cursor-pointer"
      >
        <div className="w-5 h-0.5 bg-[#1B4332] dark:bg-white rounded-full" />
        <div className="w-5 h-0.5 bg-[#1B4332] dark:bg-white rounded-full" />
        <div className="w-5 h-0.5 bg-[#1B4332] dark:bg-white rounded-full" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[60] bg-[#18241F]/35 dark:bg-black/45 backdrop-blur-sm flex justify-end"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              onClick={(e) => e.stopPropagation()}
              className="w-80 max-w-full h-full bg-[#F4F2EC] dark:bg-stone-900 shadow-2xl flex flex-col p-8 border-l border-[#1B4332]/20 dark:border-stone-800 overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-8 pb-4 border-b border-[#1B4332]/15 dark:border-stone-800">
                <h2 className="text-2xl font-display font-black text-reserve-dark dark:text-reserve-light">
                  Menu
                </h2>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close navigation menu"
                  className="min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center rounded-full bg-[#E4E0D4] dark:bg-stone-800 text-[#18241F] dark:text-stone-300 hover:text-reserve-dark dark:hover:text-white border border-[#1B4332]/15 dark:border-stone-700 transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="flex flex-col gap-5">
                {activePersona !== 'landing' && (
                  <button
                    type="button"
                    onClick={() => handleGo('landing')}
                    className="min-h-[44px] flex items-center justify-between p-4 rounded-xl bg-[#ECE9DF] dark:bg-stone-800 shadow-sm border border-[#1B4332]/15 dark:border-stone-700 text-left font-semibold text-[#18241F] dark:text-white hover:bg-[#E4E0D4] dark:hover:bg-stone-700 transition-colors cursor-pointer"
                  >
                    <span>Back to Home</span>
                    <span>→</span>
                  </button>
                )}

                <div className="p-4 rounded-xl bg-[#ECE9DF] dark:bg-stone-800 shadow-sm border border-[#1B4332]/15 dark:border-stone-700 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#18241F] dark:text-white">Appearance</span>
                    <span className="text-[11px] font-semibold text-[#2D6A4F] dark:text-[#52B788]">
                      {isDark ? 'Dark Mode' : 'Light Paper'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2" role="group" aria-label="Theme selection">
                    <button
                      type="button"
                      onClick={() => setThemePreference(false)}
                      aria-pressed={!isDark}
                      className={`min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                        !isDark
                          ? 'bg-[#1B4332] text-[#F4F2EC] border-[#1B4332] shadow-sm'
                          : 'bg-[#F4F2EC] dark:bg-stone-900 text-[#18241F] dark:text-stone-300 border-[#1B4332]/20 dark:border-stone-700 hover:bg-[#E4E0D4] dark:hover:bg-stone-700'
                      }`}
                    >
                      <span>☀️</span> Light
                    </button>
                    <button
                      type="button"
                      onClick={() => setThemePreference(true)}
                      aria-pressed={isDark}
                      className={`min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                        isDark
                          ? 'bg-[#52B788] text-[#07130E] border-[#52B788] shadow-sm'
                          : 'bg-[#F4F2EC] dark:bg-stone-900 text-[#18241F] dark:text-stone-300 border-[#1B4332]/20 dark:border-stone-700 hover:bg-[#E4E0D4] dark:hover:bg-stone-700'
                      }`}
                    >
                      <span>🌙</span> Dark
                    </button>
                  </div>
                </div>

                {/* Account / Authentication Section */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-[#5A6660] dark:text-stone-400 uppercase tracking-widest">
                    Account
                  </p>
                  {currentUser && !isDemoMode ? (
                    <div className="p-4 rounded-xl bg-[#ECE9DF] dark:bg-stone-800 border border-[#1B4332]/15 dark:border-stone-700 space-y-3">
                      <div>
                        <div className="text-sm font-bold text-[#18241F] dark:text-white truncate">
                          {currentUser.organization}
                        </div>
                        <div className="text-[11px] text-[#5A6660] dark:text-stone-400 truncate">
                          {currentUser.email}
                        </div>
                        <div className="text-[11px] font-bold uppercase text-reserve-dark dark:text-reserve-light mt-1">
                          Role: {currentUser.role}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleGo(currentUser.role)}
                        className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F4F2EC] text-xs font-bold cursor-pointer"
                      >
                        Open {currentUser.role.toUpperCase()} Dashboard →
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onLogout();
                          setIsOpen(false);
                        }}
                        className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#E4E0D4] dark:bg-stone-900 text-xs font-bold text-[#18241F] dark:text-stone-300 border border-[#1B4332]/15 dark:border-stone-700 cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          onOpenAuth('login', 'donor');
                        }}
                        className="w-full min-h-[44px] flex items-center justify-between p-3.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F4F2EC] border border-[#52B788]/40 text-left text-sm font-bold transition-colors cursor-pointer"
                      >
                        <span>Sign In</span>
                        <span className="text-[#52B788]">→</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          onOpenAuth('register', 'donor');
                        }}
                        className="w-full min-h-[44px] flex items-center justify-between p-3.5 rounded-xl bg-[#ECE9DF] dark:bg-stone-800 border border-[#1B4332]/15 dark:border-stone-700 text-left text-sm font-semibold text-[#18241F] dark:text-white hover:border-[#2D6A4F] dark:hover:border-[#52B788] transition-colors cursor-pointer"
                      >
                        <span>Create Account</span>
                        <span className="text-reserve-dark dark:text-reserve-light">→</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Single Menu-Accessible Demo Option */}
                <div className="border-t border-[#1B4332]/15 dark:border-stone-800 pt-5 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setShowDemoOptions((prev) => !prev)}
                    aria-expanded={showDemoOptions}
                    className="w-full min-h-[44px] flex items-center justify-between p-3.5 rounded-xl bg-[#F5E8D0]/80 dark:bg-[#18140E] border border-[#B45309]/30 dark:border-[#E8A33D]/35 text-left text-sm font-bold text-[#18241F] dark:text-[#E8A33D] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#B45309] dark:text-[#E8A33D]" />
                      <span>Interactive Demo</span>
                    </span>
                    {showDemoOptions ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  {showDemoOptions && (
                    <div className="p-3 rounded-xl bg-[#ECE9DF] dark:bg-stone-800/80 border border-[#1B4332]/15 dark:border-stone-700 space-y-2">
                      <p className="text-[11px] text-[#5A6660] dark:text-stone-400 leading-snug">
                        Explore simulated local data without signing in:
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          onSelectDemoRole('donor');
                        }}
                        className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#F4F2EC] dark:bg-stone-900 border border-[#1B4332]/15 dark:border-stone-700 text-xs font-bold text-[#18241F] dark:text-white cursor-pointer"
                      >
                        <span>Donor Workspace</span>
                        <span className="text-[#2D6A4F] dark:text-[#52B788]">→</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          onSelectDemoRole('ngo');
                        }}
                        className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#F4F2EC] dark:bg-stone-900 border border-[#1B4332]/15 dark:border-stone-700 text-xs font-bold text-[#18241F] dark:text-white cursor-pointer"
                      >
                        <span>NGO Dispatch</span>
                        <span className="text-[#B45309] dark:text-[#E8A33D]">→</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          onSelectDemoRole('admin');
                        }}
                        className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#F4F2EC] dark:bg-stone-900 border border-[#1B4332]/15 dark:border-stone-700 text-xs font-bold text-[#18241F] dark:text-white cursor-pointer"
                      >
                        <span>Admin Telemetry</span>
                        <span>→</span>
                      </button>
                      {isDemoMode && onResetDemo && (
                        <button
                          type="button"
                          onClick={() => {
                            onResetDemo();
                            setIsOpen(false);
                          }}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-[#E4E0D4] dark:bg-stone-800 border border-[#1B4332]/20 dark:border-stone-600 text-xs font-bold text-[#18241F] dark:text-stone-200 cursor-pointer"
                        >
                          Reset Demo Data
                        </button>
                      )}
                      {isDemoMode && (
                        <button
                          type="button"
                          onClick={() => {
                            onLogout();
                            setIsOpen(false);
                          }}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-stone-200/80 dark:bg-stone-950 text-xs font-bold text-stone-700 dark:text-stone-300 cursor-pointer"
                        >
                          Exit Demo Mode
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
