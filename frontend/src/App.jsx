import React, { Suspense, lazy, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Play, Utensils, HeartHandshake, User } from 'lucide-react';
import HeroLanding from './components/HeroLanding';
import DashboardShell from './components/DashboardShell';
import CreateListingModal from './components/CreateListingModal';
import HamburgerMenu from './components/HamburgerMenu';
import {
  createSampleForecasts,
  ACTIVE_DONOR_PROFILE,
  PARTNER_NGOS,
  defaultStorageForFoodType,
  defaultPackagingForFoodType,
} from './data/mockReServeData';
import { evaluateMatchForNGO, formatCountdownParts } from './utils/matching';
import {
  DEMO_USERS,
  loadDemoState,
  saveDemoState,
  resetDemoState,
} from './utils/demoStore';

const AuthPage = lazy(() => import('./components/AuthPage'));
const DonorDashboard = lazy(() => import('./components/DonorDashboard'));
const NGODashboard = lazy(() => import('./components/NGODashboard'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));

function ViewLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="px-5 py-3 rounded-2xl bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/20 dark:border-[#52B788]/30 text-xs font-bold text-[#1B4332] dark:text-[#52B788] shadow-sm">
        Loading ReServe workspace...
      </div>
    </div>
  );
}

function buildActivityItems(prevState, type, title, message, auditAction = null, detailId = 'workflow') {
  const nowIso = new Date().toISOString();
  const id = `notif-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
  const nextNotifications = [{ id, type, title, message, time: 'Just now' }, ...prevState.notifications].slice(0, 12);
  const nextAuditLogs = auditAction
    ? [
        {
          id: `audit-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`,
          actor_email: prevState.currentUser?.email || 'demo@reserve.local',
          actor_role: prevState.currentUser?.role || 'partner',
          action: auditAction,
          target_type: 'workflow',
          target_id: detailId,
          detail: message,
          created_at: nowIso,
        },
        ...prevState.auditLogs,
      ].slice(0, 30)
    : prevState.auditLogs;

  return { notifications: nextNotifications, auditLogs: nextAuditLogs };
}

function App() {
  const [demoState, setDemoState] = useState(() => loadDemoState());
  const [showDemo, setShowDemo] = useState(false);
  const [authConfig, setAuthConfig] = useState({ mode: 'demo', role: 'donor', nonce: 0 });
  const [forecastLoading, setForecastLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const {
    activePersona,
    hasVisitedDashboard,
    currentUser,
    ngoTotalCapacity,
    listings,
    forecasts,
    partners,
    disputes,
    notifications,
    auditLogs,
  } = demoState;

  useEffect(() => {
    saveDemoState(demoState);
  }, [demoState]);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 3500);
    return () => clearTimeout(timer);
  }, [notification]);

  // Real-time countdown decrement every 60s across open, allocated, and in-transit batches
  useEffect(() => {
    const interval = setInterval(() => {
      setDemoState((prev) => ({
        ...prev,
        listings: prev.listings.map((item) => {
          if (
            item.status !== 'open' &&
            item.status !== 'allocated' &&
            item.status !== 'in_transit'
          ) {
            return item;
          }
          const nextMins = Math.max(0, Number((item.minutes_to_expiry - 1).toFixed(1)));
          return {
            ...item,
            minutes_to_expiry: nextMins,
            is_expired: nextMins <= 0,
            status: nextMins <= 0 && item.status === 'open' ? 'expired' : item.status,
          };
        }),
      }));
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleOpenAuth = useCallback((mode = 'demo', role = 'donor') => {
    setAuthConfig({ mode, role, nonce: Date.now() });
    setDemoState((prev) => ({
      ...prev,
      hasVisitedDashboard: true,
      activePersona: 'auth',
    }));
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const selectDemoRole = useCallback((role) => {
    const targetRole = role === 'ngo' || role === 'admin' ? role : 'donor';
    const profile = { ...DEMO_USERS[targetRole] };
    setDemoState((prev) => {
      const activity = buildActivityItems(
        { ...prev, currentUser: profile },
        'auth',
        `${targetRole.toUpperCase()} Demo Active`,
        `Opened ${profile.organization} (${targetRole.toUpperCase()} Presentation Demo).`,
        'demo_role_selected',
        targetRole
      );
      return {
        ...prev,
        currentUser: profile,
        activePersona: targetRole,
        hasVisitedDashboard: true,
        ...activity,
      };
    });
    setNotification(`Opened ${profile.organization} (${targetRole.toUpperCase()} Demo).`);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleCustomDemoEntry = useCallback((userProfile) => {
    const targetRole = userProfile.role === 'ngo' || userProfile.role === 'admin' ? userProfile.role : 'donor';
    setDemoState((prev) => {
      const nextPartners =
        targetRole === 'donor' || targetRole === 'ngo'
          ? [
              {
                id: userProfile.ngoId || userProfile.donorId || `p-demo-${Date.now()}`,
                name: userProfile.organization,
                orgType: targetRole === 'ngo' ? 'NGO' : 'Donor',
                registrationId: userProfile.registrationNumber || 'DEMO-PARTNER',
                address: 'Local Presentation Sandbox',
                capacityMeals: targetRole === 'ngo' ? 150 : 60,
                coldStorage: targetRole === 'ngo',
                status: 'approved',
                submittedAt: 'Just now',
              },
              ...prev.partners,
            ]
          : prev.partners;
      const activity = buildActivityItems(
        { ...prev, currentUser: userProfile },
        'auth',
        `Custom ${targetRole.toUpperCase()} Demo`,
        `Entered demo workspace as ${userProfile.organization}.`,
        'custom_demo_entry',
        userProfile.id
      );
      return {
        ...prev,
        currentUser: userProfile,
        partners: nextPartners,
        activePersona: targetRole,
        hasVisitedDashboard: true,
        ...activity,
      };
    });
    setNotification(`Signed into local demo as ${userProfile.organization} (${targetRole.toUpperCase()}).`);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const setActivePersona = useCallback(
    (persona) => {
      if (persona === 'landing' || persona === 'auth') {
        setDemoState((prev) => ({
          ...prev,
          hasVisitedDashboard: persona === 'auth' ? true : prev.hasVisitedDashboard,
          activePersona: persona,
        }));
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      if (persona === 'admin' && currentUser?.role !== 'admin') {
        selectDemoRole('admin');
        return;
      }

      if ((persona === 'donor' || persona === 'ngo') && currentUser?.role !== persona) {
        selectDemoRole(persona);
        return;
      }

      setDemoState((prev) => ({
        ...prev,
        hasVisitedDashboard: true,
        activePersona: persona,
      }));
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [currentUser, selectDemoRole]
  );

  const handleLogout = useCallback(() => {
    setDemoState((prev) => {
      const activity = buildActivityItems(
        prev,
        'auth',
        'Demo session exited',
        'Returned to public ReServe presentation landing view.',
        'demo_session_exit',
        'session'
      );
      return {
        ...prev,
        currentUser: null,
        activePersona: 'landing',
        ...activity,
      };
    });
    setNotification('Exited demo workspace. Select any role to resume.');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleResetDemo = useCallback((preserveRole = 'admin') => {
    const fresh = resetDemoState(preserveRole);
    setDemoState(preserveRole ? fresh : { ...fresh, hasVisitedDashboard: true });
    setNotification('Demo data restored to initial presentation state.');
  }, []);

  const handleStartPresentation = useCallback(() => {
    const fresh = resetDemoState('donor');
    setDemoState(fresh);
    setNotification('Presentation started — clean sample data loaded in Donor Demo.');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleGenerateForecast = async () => {
    setForecastLoading(true);
    try {
      const refreshed = createSampleForecasts(Date.now()).map((f, idx) => {
        const delta = idx % 2 === 0 ? 3 : -2;
        const meals = Math.max(24, Math.round(f.predicted_quantity_meals + delta));
        return {
          ...f,
          predicted_quantity_meals: meals,
          confidence_lower: Math.max(12, meals - 6),
          confidence_upper: meals + 7,
          estimated_savings_usd: Math.round(meals * ACTIVE_DONOR_PROFILE.avg_meal_value_usd),
        };
      });
      setDemoState((prev) => ({ ...prev, forecasts: refreshed }));
      setNotification('AI Forecast • Simulated Model Output updated across 7 days.');
    } finally {
      setForecastLoading(false);
    }
  };

  const handleCreateListing = async (input) => {
    const now = new Date();
    const prepHours = Number(input.prep_hrs) || 1;
    const expiryHours = Math.max(0.5, Number(input.expiry_hrs) || 3);
    const prepTime = new Date(now.getTime() - prepHours * 3600000);
    const expiryTime = new Date(now.getTime() + expiryHours * 3600000);
    const handoverCode = `RS-${Math.floor(1000 + Math.random() * 9000)}`;

    const orgName =
      currentUser?.role === 'donor' ? currentUser.organization : ACTIVE_DONOR_PROFILE.name;

    const resolvedStorage =
      input.storage_temp || defaultStorageForFoodType(input.food_type);
    const resolvedPackaging =
      input.packaging_condition || defaultPackagingForFoodType(input.food_type);

    const localCreated = {
      id: `local-${Date.now()}`,
      donor_id: currentUser?.donorId || ACTIVE_DONOR_PROFILE.id,
      donor_name: orgName,
      title: input.title,
      food_type: input.food_type,
      quantity_meals: Number(input.quantity_meals),
      description: input.description || 'Prepared today and packed for NGO rescue dispatch.',
      pickup_address: input.pickup_address || ACTIVE_DONOR_PROFILE.address,
      latitude: ACTIVE_DONOR_PROFILE.latitude,
      longitude: ACTIVE_DONOR_PROFILE.longitude,
      prep_time: prepTime.toISOString(),
      expiry_time: expiryTime.toISOString(),
      dietary_flags: input.dietary_flags || ['vegetarian'],
      allergens: input.allergens || [],
      storage_temp: resolvedStorage,
      packaging_condition: resolvedPackaging,
      handover_code: handoverCode,
      pickup_notes: input.pickup_notes || 'Check in at kitchen service counter.',
      status: 'open',
      minutes_to_expiry: Math.round(expiryHours * 60),
      is_expired: false,
      handling_note: `${resolvedStorage} • ${resolvedPackaging}`,
    };

    setDemoState((prev) => {
      const activity = buildActivityItems(
        prev,
        'listing',
        'Surplus batch broadcast',
        `${orgName} listed ${localCreated.quantity_meals} meals (${localCreated.title}).`,
        'listing_created',
        localCreated.id
      );
      return {
        ...prev,
        listings: [localCreated, ...prev.listings],
        ...activity,
      };
    });
    setNotification(`Posted "${localCreated.title}" (${localCreated.quantity_meals} meals) to Active Listings.`);
    return localCreated;
  };

  const handleAutoAllocate = async (
    listingId,
    ngoOverride = null,
    { dispatchImmediately = false } = {}
  ) => {
    const targetListing = listings.find((l) => l.id === listingId);
    if (!targetListing) return;

    const candidatesPool = ngoOverride ? [ngoOverride, ...PARTNER_NGOS] : PARTNER_NGOS;
    const uniquePool = candidatesPool
      .filter((ngo, idx, arr) => arr.findIndex((n) => n.id === ngo.id) === idx)
      .map((ngo) => {
        const totalCap =
          ngoOverride && ngo.id === ngoOverride.id
            ? ngoOverride.total_capacity_meals
            : ngo.id === 'ngo-hope-haven'
            ? ngoTotalCapacity
            : ngo.total_capacity_meals;
        const usedMeals = listings
          .filter(
            (l) =>
              (l.status === 'allocated' || l.status === 'in_transit') &&
              (l.allocated_ngo_id === ngo.id ||
                l.allocated_ngo_name === ngo.name ||
                (!l.allocated_ngo_name && ngo.id === 'ngo-hope-haven'))
          )
          .reduce((sum, l) => sum + (l.quantity_meals || 0), 0);
        return {
          ...ngo,
          total_capacity_meals: totalCap,
          current_capacity_meals:
            ngoOverride && ngo.id === ngoOverride.id
              ? ngoOverride.current_capacity_meals
              : Math.max(0, totalCap - usedMeals),
        };
      });

    const evaluated = uniquePool
      .map((ngo) => ({ ngo, match: evaluateMatchForNGO(targetListing, ngo) }))
      .filter((entry) => entry.match.isFeasible)
      .sort((a, b) => b.match.totalScore - a.match.totalScore);

    if (evaluated.length === 0) {
      const reasons = uniquePool
        .map((ngo) => evaluateMatchForNGO(targetListing, ngo).rejectionReason)
        .filter(Boolean);
      setNotification(
        `No eligible match: ${reasons[0] || 'capacity insufficient or pickup exceeds expiry window.'}`
      );
      return;
    }

    const best = evaluated[0];
    const nextStatus = dispatchImmediately ? 'in_transit' : 'allocated';

    setDemoState((prev) => {
      const activity = buildActivityItems(
        prev,
        'match',
        dispatchImmediately ? 'Nearest NGO dispatched' : 'AI route matched',
        `${targetListing.title} -> ${best.ngo.name} (${best.match.matchPercent}%). ${best.match.explainableSummary}`,
        dispatchImmediately ? 'listing_dispatched' : 'listing_allocated',
        listingId
      );
      return {
        ...prev,
        listings: prev.listings.map((item) =>
          item.id === listingId
            ? {
                ...item,
                status: nextStatus,
                allocated_ngo_id: best.ngo.id,
                allocated_ngo_name: best.ngo.name,
                allocation_score: best.match.matchPercent,
                allocation_factors: {
                  urgency: best.match.urgencyScore,
                  proximity: best.match.proximityScore,
                  capacity: best.match.capacityScore,
                  marginMin: best.match.marginMin,
                },
                allocation_explanation: best.match.explainableSummary,
              }
            : item
        ),
        ...activity,
      };
    });

    setNotification(
      dispatchImmediately
        ? `Dispatched "${targetListing.title}" to ${best.ngo.name} (${best.match.matchPercent}% match • En Route / In Transit).`
        : `Matched "${targetListing.title}" to ${best.ngo.name} (${best.match.matchPercent}% score, ${best.match.distanceKm} km away).`
    );
  };

  const handleUpdateStatus = async (listingId, newStatus, { handoverCode } = {}) => {
    const targetListing = listings.find((l) => l.id === listingId);
    if (
      handoverCode &&
      targetListing?.handover_code &&
      handoverCode.trim().toUpperCase() !== targetListing.handover_code.trim().toUpperCase()
    ) {
      setNotification('Pickup verification code mismatch. Use the code shown on the batch card or leave blank.');
      return false;
    }

    setDemoState((prev) => {
      const activity = buildActivityItems(
        prev,
        'pickup',
        newStatus === 'in_transit' ? 'Pickup dispatched' : 'Handover verified',
        `Updated ${targetListing?.title || listingId} to ${newStatus.replace('_', ' ')}.`,
        'listing_status_updated',
        listingId
      );
      return {
        ...prev,
        listings: prev.listings.map((l) =>
          l.id === listingId
            ? {
                ...l,
                status: newStatus,
                pickup_duration_min: newStatus === 'picked_up' ? 11 : l.pickup_duration_min,
              }
            : l
        ),
        ...activity,
      };
    });

    setNotification(
      newStatus === 'picked_up'
        ? `Confirmed Picked Up for "${targetListing?.title || 'batch'}"! Impact metrics updated.`
        : newStatus === 'in_transit'
        ? `Pickup dispatched for "${targetListing?.title || 'batch'}" — status is now In Transit.`
        : `Listing status updated to ${newStatus}.`
    );
    return true;
  };

  const handlePartnerDecision = async (partnerId, newStatus) => {
    const partnerObj = partners.find((p) => p.id === partnerId);
    setDemoState((prev) => {
      const activity = buildActivityItems(
        prev,
        'admin',
        `Partner ${newStatus}`,
        `Admin marked ${partnerObj?.name || partnerId} as ${newStatus}.`,
        `partner_${newStatus}`,
        partnerId
      );
      return {
        ...prev,
        partners: prev.partners.map((p) => (p.id === partnerId ? { ...p, status: newStatus } : p)),
        ...activity,
      };
    });
    setNotification(`${partnerObj?.name || 'Partner'} marked as ${newStatus.toUpperCase()}.`);
  };

  const handleUpdateDispute = async (disputeId, newStatus) => {
    const disputeObj = disputes.find((d) => d.id === disputeId);
    setDemoState((prev) => {
      const activity = buildActivityItems(
        prev,
        'admin',
        `Dispute ${newStatus}`,
        `Updated ${disputeObj?.title || disputeId} -> ${newStatus}.`,
        'dispute_updated',
        disputeId
      );
      return {
        ...prev,
        disputes: prev.disputes.map((d) => (d.id === disputeId ? { ...d, status: newStatus } : d)),
        ...activity,
      };
    });
    setNotification(`Dispute ${disputeId} marked as ${newStatus.toUpperCase()}.`);
  };

  const handleNgoCapacityChange = useCallback((nextVal) => {
    setDemoState((prev) => ({
      ...prev,
      ngoTotalCapacity:
        typeof nextVal === 'function' ? nextVal(prev.ngoTotalCapacity) : nextVal,
    }));
  }, []);

  return (
    <div className="min-h-screen bg-[#F4F2EC] dark:bg-stone-900 font-sans overflow-x-clip">
      <HamburgerMenu
        activePersona={activePersona}
        setActivePersona={setActivePersona}
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
        onSelectDemoRole={selectDemoRole}
        onStartPresentation={handleStartPresentation}
        onLogout={handleLogout}
      />

      {/* Non-overlapping Bottom Toast Notification */}
      <div
        aria-live="polite"
        className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-[90] pointer-events-none w-[92vw] max-w-lg flex justify-center"
      >
        <AnimatePresence>
          {notification && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="pointer-events-auto bg-[#0A1A14] border border-[#52B788]/50 text-white px-5 py-3 rounded-2xl shadow-2xl font-semibold text-xs sm:text-sm flex items-center gap-2.5 text-left"
            >
              <span className="w-2 h-2 rounded-full bg-[#52B788] shrink-0" />
              <span>{notification}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <main className="w-full min-h-screen">
        {activePersona === 'landing' && (
          <div className="w-full">
            <HeroLanding
              setActivePersona={setActivePersona}
              skipReveal={hasVisitedDashboard}
              onOpenAuth={handleOpenAuth}
              onSelectDemoRole={selectDemoRole}
              onResetDemo={() => handleResetDemo(null)}
              onStartPresentation={handleStartPresentation}
              currentUser={currentUser}
              showDemo={showDemo}
              onToggleDemo={setShowDemo}
            />

            {/* Dedicated Mobile Bottom Navigation on Landing Page */}
            <nav
              aria-label="Mobile landing navigation"
              className="fixed bottom-0 inset-x-0 z-50 lg:hidden bg-[#ECE9DF] dark:bg-[#0A1A14]/95 border-t border-[#1B4332]/20 dark:border-stone-700 px-2 py-1.5 shadow-[0_-6px_20px_-8px_rgba(27,67,50,0.16)]"
            >
              <div className="grid grid-cols-5 gap-1">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[10px] font-bold text-[#1B4332] dark:text-[#52B788] cursor-pointer"
                >
                  <Home className="w-4 h-4 mb-1" />
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDemo(true);
                    setTimeout(() => {
                      document.getElementById('product-demo')?.scrollIntoView({ behavior: 'smooth' });
                    }, 120);
                  }}
                  className="flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[10px] font-bold text-[#3E4C45] dark:text-stone-300 cursor-pointer"
                >
                  <Play className="w-4 h-4 mb-1 text-[#2D6A4F] dark:text-[#52B788]" />
                  Demo
                </button>
                <button
                  type="button"
                  onClick={() => selectDemoRole('donor')}
                  className="flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[10px] font-bold text-[#18241F] dark:text-stone-200 cursor-pointer"
                >
                  <Utensils className="w-4 h-4 mb-1 text-[#2D6A4F] dark:text-[#52B788]" />
                  Donor
                </button>
                <button
                  type="button"
                  onClick={() => selectDemoRole('ngo')}
                  className="flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[10px] font-bold text-[#18241F] dark:text-stone-200 cursor-pointer"
                >
                  <HeartHandshake className="w-4 h-4 mb-1 text-[#B45309] dark:text-reserve-urgency" />
                  NGO
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAuth('demo', currentUser?.role || 'donor')}
                  className="flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[10px] font-bold text-[#18241F] dark:text-stone-200 cursor-pointer"
                >
                  <User className="w-4 h-4 mb-1 text-[#B45309] dark:text-reserve-urgency" />
                  Access
                </button>
              </div>
            </nav>
          </div>
        )}

        {activePersona === 'auth' && (
          <Suspense fallback={<ViewLoader />}>
            <AuthPage
              key={`auth-${authConfig.role}-${authConfig.nonce}`}
              initialRole={authConfig.role}
              onSelectDemoRole={selectDemoRole}
              onCustomDemoEntry={handleCustomDemoEntry}
              onCancel={() => setActivePersona('landing')}
            />
          </Suspense>
        )}

        {activePersona === 'donor' && (
          <Suspense fallback={<ViewLoader />}>
            <DashboardShell
              persona="donor"
              setActivePersona={setActivePersona}
              currentUser={currentUser}
              onOpenAuth={handleOpenAuth}
              onEnterDemoRole={selectDemoRole}
              title="Donor Console"
              subtitle="Manage your surplus, predictive models, and waste savings."
              actionSlot={
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  + Create Listing
                </button>
              }
            >
              <DonorDashboard
                currentUser={currentUser}
                notifications={notifications}
                forecasts={forecasts}
                onGenerateForecast={handleGenerateForecast}
                forecastLoading={forecastLoading}
                listings={listings}
                loading={false}
                onCreateListing={handleCreateListing}
                onAutoAllocate={handleAutoAllocate}
                onUpdateStatus={handleUpdateStatus}
                setShowCreateModal={setShowCreateModal}
                formatCountdown={formatCountdownParts}
              />
            </DashboardShell>
          </Suspense>
        )}

        {activePersona === 'ngo' && (
          <Suspense fallback={<ViewLoader />}>
            <DashboardShell
              persona="ngo"
              setActivePersona={setActivePersona}
              currentUser={currentUser}
              onOpenAuth={handleOpenAuth}
              onEnterDemoRole={selectDemoRole}
              title="NGO Dispatch"
              subtitle="Review intelligent allocations, route ETAs, and claim surplus."
            >
              <NGODashboard
                currentUser={currentUser}
                notifications={notifications}
                listings={listings}
                ngoTotalCapacity={ngoTotalCapacity}
                onChangeNgoTotalCapacity={handleNgoCapacityChange}
                formatCountdown={formatCountdownParts}
                handleAutoAllocate={handleAutoAllocate}
                handleUpdateStatus={handleUpdateStatus}
              />
            </DashboardShell>
          </Suspense>
        )}

        {activePersona === 'admin' && (
          <Suspense fallback={<ViewLoader />}>
            <DashboardShell
              persona="admin"
              setActivePersona={setActivePersona}
              currentUser={currentUser}
              onOpenAuth={handleOpenAuth}
              onEnterDemoRole={selectDemoRole}
              title="Admin Demo"
              subtitle="Sample platform metrics, partner approvals, active rescues, and audit trail."
            >
              <AdminDashboard
                listings={listings}
                loading={false}
                partners={partners}
                onPartnerDecision={handlePartnerDecision}
                disputes={disputes}
                onUpdateDispute={handleUpdateDispute}
                onAutoAllocate={handleAutoAllocate}
                onUpdateStatus={handleUpdateStatus}
                onResetDemo={() => handleResetDemo('admin')}
                formatCountdown={formatCountdownParts}
                auditLogs={auditLogs}
              />
            </DashboardShell>
          </Suspense>
        )}
      </main>

      <CreateListingModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreateListing={handleCreateListing}
        setNotification={setNotification}
      />
    </div>
  );
}

export default App;
