import React, { Suspense, lazy, useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Play, Utensils, HeartHandshake, User } from 'lucide-react';
import HeroLanding from './components/HeroLanding';
import DashboardShell from './components/DashboardShell';
import CreateListingModal from './components/CreateListingModal';
import HamburgerMenu from './components/HamburgerMenu';
import {
  createSampleListings,
  createSampleForecasts,
  ACTIVE_DONOR_PROFILE,
  PARTNER_NGOS,
  defaultStorageForFoodType,
  defaultPackagingForFoodType,
} from './data/mockReServeData';
import { INITIAL_PENDING_PARTNERS, INITIAL_DISPUTES } from './data/adminMockData';
import { evaluateMatchForNGO, formatCountdownParts } from './utils/matching';
import {
  apiFetch,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
} from './utils/api';
import {
  DEMO_STATE_KEY,
  DEMO_USERS,
  createInitialDemoState,
  loadDemoState,
  saveDemoState,
  resetDemoState,
} from './utils/demoStore';

const AuthPage = lazy(() => import('./components/AuthPage'));
const DonorDashboard = lazy(() => import('./components/DonorDashboard'));
const NGODashboard = lazy(() => import('./components/NGODashboard'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));

const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    type: 'urgent',
    title: 'Urgent perishability alert',
    message: 'Dal Tadka, Rice & Phulkas (45 meals) expires soon.',
    time: 'Just now',
  },
];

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
          actor_email: prevState.currentUser?.email || 'system@reserve.local',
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
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [activePersonaState, setActivePersonaState] = useState('landing');
  const [hasVisitedDashboard, setHasVisitedDashboard] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => {
    const u = getStoredUser();
    return u && !u.isDemo ? u : null;
  });

  // Live / authenticated workspace state
  const [listings, setListings] = useState(() => createSampleListings(Date.now()));
  const [forecasts, setForecasts] = useState(() => createSampleForecasts(Date.now()));
  const [ngoTotalCapacity, setNgoTotalCapacity] = useState(150);
  const [partners, setPartners] = useState(INITIAL_PENDING_PARTNERS);
  const [disputes, setDisputes] = useState(INITIAL_DISPUTES);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Isolated Demo Mode state (strictly activated from Menu -> Interactive Demo)
  const [demoState, setDemoState] = useState(() => createInitialDemoState());

  const [showDemo, setShowDemo] = useState(false);
  const [authConfig, setAuthConfig] = useState({ mode: 'login', role: 'donor', nonce: 0 });
  const [forecastLoading, setForecastLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const activePersona = isDemoMode ? demoState.activePersona : activePersonaState;
  const activeUser = isDemoMode ? demoState.currentUser : currentUser;
  const activeListings = isDemoMode ? demoState.listings : listings;
  const activeForecasts = isDemoMode ? demoState.forecasts : forecasts;
  const activeNgoCapacity = isDemoMode ? demoState.ngoTotalCapacity : ngoTotalCapacity;
  const activePartners = isDemoMode ? demoState.partners : partners;
  const activeDisputes = isDemoMode ? demoState.disputes : disputes;
  const activeNotifications = isDemoMode ? demoState.notifications : notifications;
  const activeAuditLogs = isDemoMode ? demoState.auditLogs : auditLogs;

  const skipSyncSaveRef = useRef(false);

  useEffect(() => {
    if (!isDemoMode) return;
    if (skipSyncSaveRef.current) {
      skipSyncSaveRef.current = false;
      return;
    }
    saveDemoState(demoState);
  }, [isDemoMode, demoState]);

  // Sync interactive demo state live across open tabs via localStorage
  useEffect(() => {
    if (!isDemoMode) return undefined;
    const handleStorage = (e) => {
      if (e.key !== DEMO_STATE_KEY || !e.newValue) return;
      try {
        const synced = JSON.parse(e.newValue);
        if (!synced || !Array.isArray(synced.listings)) return;
        skipSyncSaveRef.current = true;
        setDemoState((prev) => ({
          ...prev,
          listings: synced.listings,
          forecasts: Array.isArray(synced.forecasts) ? synced.forecasts : prev.forecasts,
          ngoTotalCapacity:
            typeof synced.ngoTotalCapacity === 'number'
              ? synced.ngoTotalCapacity
              : prev.ngoTotalCapacity,
          partners: Array.isArray(synced.partners) ? synced.partners : prev.partners,
          disputes: Array.isArray(synced.disputes) ? synced.disputes : prev.disputes,
          notifications: Array.isArray(synced.notifications)
            ? synced.notifications
            : prev.notifications,
          auditLogs: Array.isArray(synced.auditLogs) ? synced.auditLogs : prev.auditLogs,
        }));
      } catch {
        // Ignore malformed cross-tab payload
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [isDemoMode]);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 3500);
    return () => clearTimeout(timer);
  }, [notification]);

  // Verify stored JWT session against backend when available
  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;
    let active = true;
    (async () => {
      try {
        const res = await apiFetch('/api/v1/auth/me', { timeoutMs: 4000 });
        if (!active) return;
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const data = await res.json();
          setCurrentUser({
            id: data.id,
            role: data.role,
            name: data.full_name || data.organization_name || data.email,
            organization: data.organization_name || data.full_name || data.email,
            email: data.email,
            donorId: data.donor_id || null,
            ngoId: data.ngo_id || null,
            registrationNumber: data.registration_number || null,
            verified: Boolean(data.verified),
            totalCapacityMeals: data.total_capacity_meals || null,
            currentCapacityMeals: data.current_capacity_meals || null,
            authProvider: data.auth_provider || 'email',
            isDemo: false,
          });
        } else if (res.status === 401) {
          clearAuthSession();
          setCurrentUser(null);
        }
      } catch {
        // Backend offline; retain explicit error feedback on next auth/write action
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const fetchLiveListings = useCallback(async () => {
    if (!getStoredToken()) return;
    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/listings/', { timeoutMs: 4500 });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setListings(data);
        }
      }
    } catch {
      // Keep current listings if offline
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchLiveAuditLogs = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const res = await apiFetch('/api/v1/admin/audit-logs?limit=25', { timeoutMs: 4500 });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setAuditLogs(data);
        }
      }
    } catch {
      // Keep local audit list if unreachable
    }
  }, []);

  useEffect(() => {
    if (isDemoMode || !currentUser) return undefined;
    const id = setTimeout(() => {
      fetchLiveListings();
      if (currentUser.role === 'admin') {
        fetchLiveAuditLogs();
      }
    }, 0);
    return () => clearTimeout(id);
  }, [isDemoMode, currentUser, fetchLiveListings, fetchLiveAuditLogs]);

  // Countdown tick across open, allocated, and in-transit items
  useEffect(() => {
    const interval = setInterval(() => {
      const tickMap = (list) =>
        list.map((item) => {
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
        });

      if (isDemoMode) {
        setDemoState((prev) => ({ ...prev, listings: tickMap(prev.listings) }));
      } else {
        setListings((prev) => tickMap(prev));
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [isDemoMode]);

  const handleOpenAuth = useCallback((mode = 'login', role = 'donor') => {
    setIsDemoMode(false);
    setAuthConfig({ mode, role, nonce: Date.now() });
    setHasVisitedDashboard(true);
    setActivePersonaState('auth');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const setActivePersona = useCallback(
    (persona) => {
      if (isDemoMode) {
        if (persona === 'landing') {
          setDemoState((prev) => ({ ...prev, activePersona: 'landing' }));
          window.scrollTo({ top: 0, behavior: 'instant' });
          return;
        }
        if (persona === 'auth') {
          handleOpenAuth('login', 'donor');
          return;
        }
        setDemoState((prev) => ({
          ...prev,
          activePersona: persona,
          hasVisitedDashboard: true,
        }));
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      if (persona === 'landing' || persona === 'auth') {
        if (persona === 'auth') setHasVisitedDashboard(true);
        setActivePersonaState(persona);
        window.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      // Strict RBAC enforcement in real authentication mode
      if (!currentUser) {
        setNotification(`Please sign in to access ${persona.toUpperCase()} workspace.`);
        handleOpenAuth('login', persona);
        return;
      }

      if (persona === 'admin' && currentUser.role !== 'admin') {
        setNotification('Administrator credentials required to open Admin Telemetry.');
        handleOpenAuth('login', 'admin');
        return;
      }

      if (
        (persona === 'donor' || persona === 'ngo') &&
        currentUser.role !== 'admin' &&
        currentUser.role !== persona
      ) {
        setNotification(`Signed in as ${currentUser.role.toUpperCase()}. Sign in with a ${persona.toUpperCase()} account to switch.`);
        handleOpenAuth('login', persona);
        return;
      }

      setHasVisitedDashboard(true);
      setActivePersonaState(persona);
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [isDemoMode, currentUser, handleOpenAuth]
  );

  const selectDemoRole = useCallback((role) => {
    const targetRole = role === 'ngo' || role === 'admin' ? role : 'donor';
    const loaded = loadDemoState();
    const profile = { ...DEMO_USERS[targetRole] };
    const nextState = {
      ...loaded,
      currentUser: profile,
      activePersona: targetRole,
      hasVisitedDashboard: true,
      ...buildActivityItems(
        { ...loaded, currentUser: profile },
        'auth',
        `${targetRole.toUpperCase()} Interactive Demo`,
        `Opened ${profile.organization} (${targetRole.toUpperCase()} sandbox).`,
        'demo_role_selected',
        targetRole
      ),
    };
    setDemoState(nextState);
    setIsDemoMode(true);
    setHasVisitedDashboard(true);
    setNotification(`Entered Interactive Demo as ${profile.organization} (${targetRole.toUpperCase()}).`);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleAuthSuccess = (userProfile, { isNewSignup = false } = {}) => {
    setIsDemoMode(false);
    setCurrentUser(userProfile);
    setHasVisitedDashboard(true);
    setActivePersonaState(userProfile.role);
    setNotification(
      isNewSignup
        ? `Account created! Welcome, ${userProfile.organization}.`
        : `Signed in as ${userProfile.organization} (${userProfile.role.toUpperCase()}).`
    );
    fetchLiveListings();
    if (userProfile.role === 'admin') {
      fetchLiveAuditLogs();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleLogout = useCallback(() => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setActivePersonaState('landing');
      setNotification('Exited Interactive Demo mode.');
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    clearAuthSession();
    setCurrentUser(null);
    setActivePersonaState('landing');
    setNotification('Signed out cleanly.');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [isDemoMode]);

  const handleResetDemo = useCallback(() => {
    const currentRole = demoState.currentUser?.role || 'donor';
    const fresh = resetDemoState(currentRole);
    setDemoState(fresh);
    setNotification('Demo data restored to initial presentation state.');
  }, [demoState.currentUser]);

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
      if (isDemoMode) {
        setDemoState((prev) => ({ ...prev, forecasts: refreshed }));
      } else {
        setForecasts(refreshed);
      }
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
      activeUser?.role === 'donor' ? activeUser.organization : ACTIVE_DONOR_PROFILE.name;

    const resolvedStorage =
      input.storage_temp || defaultStorageForFoodType(input.food_type);
    const resolvedPackaging =
      input.packaging_condition || defaultPackagingForFoodType(input.food_type);

    const payload = {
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
    };

    if (!isDemoMode && getStoredToken()) {
      try {
        const res = await apiFetch('/api/v1/listings/', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const created = await res.json();
          setListings((prev) => [created, ...prev]);
          setNotification(`Posted "${created.title}" (${created.quantity_meals} meals).`);
          return created;
        }
        let detail = `HTTP ${res.status}`;
        if (ct.includes('application/json')) {
          const errBody = await res.json().catch(() => null);
          if (errBody?.detail) detail = errBody.detail;
        }
        setNotification(`Could not save listing to server (${detail}).`);
        return null;
      } catch {
        setNotification('Could not reach backend server to save listing. Check your connection.');
        return null;
      }
    }

    const localCreated = {
      id: `local-${Date.now()}`,
      donor_id: activeUser?.donorId || ACTIVE_DONOR_PROFILE.id,
      donor_name: orgName,
      ...payload,
      status: 'open',
      minutes_to_expiry: Math.round(expiryHours * 60),
      is_expired: false,
      handling_note: `${resolvedStorage} • ${resolvedPackaging}`,
    };

    if (isDemoMode) {
      setDemoState((prev) => {
        const activity = buildActivityItems(
          prev,
          'listing',
          'Surplus batch broadcast',
          `${orgName} listed ${localCreated.quantity_meals} meals (${localCreated.title}).`,
          'listing_created',
          localCreated.id
        );
        return { ...prev, listings: [localCreated, ...prev.listings], ...activity };
      });
    } else {
      setListings((prev) => [localCreated, ...prev]);
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          type: 'listing',
          title: 'Surplus batch broadcast',
          message: `${orgName} listed ${localCreated.quantity_meals} meals (${localCreated.title}).`,
          time: 'Just now',
        },
        ...prev,
      ]);
    }
    setNotification(`Posted "${localCreated.title}" (${localCreated.quantity_meals} meals) to Active Listings.`);
    return localCreated;
  };

  const handleAutoAllocate = async (
    listingId,
    ngoOverride = null,
    { dispatchImmediately = false, forceSingleNgo = false } = {}
  ) => {
    const targetListing = activeListings.find((l) => l.id === listingId);
    if (!targetListing) return;

    const candidatesPool =
      forceSingleNgo && ngoOverride
        ? [ngoOverride]
        : ngoOverride
        ? [ngoOverride, ...PARTNER_NGOS]
        : PARTNER_NGOS;
    const uniquePool = candidatesPool
      .filter((ngo, idx, arr) => arr.findIndex((n) => n.id === ngo.id) === idx)
      .map((ngo) => {
        const totalCap =
          ngoOverride && ngo.id === ngoOverride.id
            ? ngoOverride.total_capacity_meals
            : ngo.id === 'ngo-hope-haven'
            ? activeNgoCapacity
            : ngo.total_capacity_meals;
        const usedMeals = activeListings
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

    if (!isDemoMode && getStoredToken()) {
      try {
        await apiFetch(`/api/v1/allocation/allocate/${listingId}`, { method: 'POST' });
      } catch {
        // Local update applies below
      }
    }

    const mapAllocated = (list) =>
      list.map((item) =>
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
      );

    if (isDemoMode) {
      setDemoState((prev) => {
        const activity = buildActivityItems(
          prev,
          'match',
          dispatchImmediately ? 'Nearest NGO dispatched' : 'AI route matched',
          `${targetListing.title} -> ${best.ngo.name} (${best.match.matchPercent}%). ${best.match.explainableSummary}`,
          dispatchImmediately ? 'listing_dispatched' : 'listing_allocated',
          listingId
        );
        return { ...prev, listings: mapAllocated(prev.listings), ...activity };
      });
    } else {
      setListings(mapAllocated);
    }

    setNotification(
      dispatchImmediately
        ? `Dispatched "${targetListing.title}" to ${best.ngo.name} (${best.match.matchPercent}% match • En Route / In Transit).`
        : `Matched "${targetListing.title}" to ${best.ngo.name} (${best.match.matchPercent}% score, ${best.match.distanceKm} km away).`
    );
  };

  const handleUpdateStatus = async (listingId, newStatus, { handoverCode } = {}) => {
    const targetListing = activeListings.find((l) => l.id === listingId);
    if (
      handoverCode &&
      targetListing?.handover_code &&
      handoverCode.trim().toUpperCase() !== targetListing.handover_code.trim().toUpperCase()
    ) {
      setNotification('Pickup verification code mismatch. Use the code shown on the batch card or leave blank.');
      return false;
    }

    if (!isDemoMode && getStoredToken()) {
      try {
        const res = await apiFetch(`/api/v1/listings/${listingId}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: newStatus, handover_code: handoverCode || undefined }),
        });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const updated = await res.json();
          setListings((prev) => prev.map((l) => (l.id === listingId ? { ...l, ...updated } : l)));
          setNotification(`Updated "${targetListing?.title || 'batch'}" to ${newStatus.replace('_', ' ')}.`);
          return true;
        }
      } catch {
        // Fallback below
      }
    }

    const mapStatus = (list) =>
      list.map((l) =>
        l.id === listingId
          ? {
              ...l,
              status: newStatus,
              pickup_duration_min: newStatus === 'picked_up' ? 11 : l.pickup_duration_min,
            }
          : l
      );

    if (isDemoMode) {
      setDemoState((prev) => {
        const activity = buildActivityItems(
          prev,
          'pickup',
          newStatus === 'in_transit' ? 'Pickup dispatched' : 'Handover verified',
          `Updated ${targetListing?.title || listingId} to ${newStatus.replace('_', ' ')}.`,
          'listing_status_updated',
          listingId
        );
        return { ...prev, listings: mapStatus(prev.listings), ...activity };
      });
    } else {
      setListings(mapStatus);
    }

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
    const partnerObj = activePartners.find((p) => p.id === partnerId);
    if (!isDemoMode && getStoredToken()) {
      try {
        await apiFetch(`/api/v1/admin/partners/${partnerId}/decision`, {
          method: 'POST',
          body: JSON.stringify({ decision: newStatus === 'approved' ? 'approved' : 'rejected' }),
        });
        fetchLiveAuditLogs();
      } catch {
        // Local update continues cleanly
      }
    }

    if (isDemoMode) {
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
    } else {
      setPartners((prev) => prev.map((p) => (p.id === partnerId ? { ...p, status: newStatus } : p)));
    }
    setNotification(`${partnerObj?.name || 'Partner'} marked as ${newStatus.toUpperCase()}.`);
  };

  const handleUpdateDispute = async (disputeId, newStatus) => {
    const disputeObj = activeDisputes.find((d) => d.id === disputeId);
    if (!isDemoMode && getStoredToken()) {
      try {
        await apiFetch(`/api/v1/admin/disputes/${disputeId}/status`, {
          method: 'POST',
          body: JSON.stringify({ status: newStatus, title: disputeObj?.title }),
        });
        fetchLiveAuditLogs();
      } catch {
        // Local update continues cleanly
      }
    }

    if (isDemoMode) {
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
    } else {
      setDisputes((prev) => prev.map((d) => (d.id === disputeId ? { ...d, status: newStatus } : d)));
    }
    setNotification(`Dispute ${disputeId} marked as ${newStatus.toUpperCase()}.`);
  };

  const handleNgoCapacityChange = useCallback(
    (nextVal) => {
      if (isDemoMode) {
        setDemoState((prev) => ({
          ...prev,
          ngoTotalCapacity:
            typeof nextVal === 'function' ? nextVal(prev.ngoTotalCapacity) : nextVal,
        }));
      } else {
        setNgoTotalCapacity((prev) => (typeof nextVal === 'function' ? nextVal(prev) : nextVal));
      }
    },
    [isDemoMode]
  );

  return (
    <div className="min-h-screen bg-[#F4F2EC] dark:bg-stone-900 font-sans overflow-x-clip">
      <HamburgerMenu
        activePersona={activePersona}
        setActivePersona={setActivePersona}
        currentUser={activeUser}
        isDemoMode={isDemoMode}
        onOpenAuth={handleOpenAuth}
        onSelectDemoRole={selectDemoRole}
        onResetDemo={handleResetDemo}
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
              currentUser={activeUser}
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
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setActivePersona('donor')}
                  className="flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[10px] font-bold text-[#18241F] dark:text-stone-200 cursor-pointer"
                >
                  <Utensils className="w-4 h-4 mb-1 text-[#2D6A4F] dark:text-[#52B788]" />
                  Donor
                </button>
                <button
                  type="button"
                  onClick={() => setActivePersona('ngo')}
                  className="flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[10px] font-bold text-[#18241F] dark:text-stone-200 cursor-pointer"
                >
                  <HeartHandshake className="w-4 h-4 mb-1 text-[#B45309] dark:text-reserve-urgency" />
                  NGO
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAuth('login', activeUser?.role || 'donor')}
                  className="flex flex-col items-center justify-center min-h-[52px] rounded-xl text-[10px] font-bold text-[#18241F] dark:text-stone-200 cursor-pointer"
                >
                  <User className="w-4 h-4 mb-1 text-[#B45309] dark:text-reserve-urgency" />
                  Sign In
                </button>
              </div>
            </nav>
          </div>
        )}

        {activePersona === 'auth' && (
          <Suspense fallback={<ViewLoader />}>
            <AuthPage
              key={`auth-${authConfig.mode}-${authConfig.role}-${authConfig.nonce}`}
              initialMode={authConfig.mode}
              initialRole={authConfig.role}
              onAuthSuccess={handleAuthSuccess}
              onCancel={() => setActivePersona('landing')}
            />
          </Suspense>
        )}

        {activePersona === 'donor' && (activeUser || isDemoMode) && (
          <Suspense fallback={<ViewLoader />}>
            <DashboardShell
              persona="donor"
              setActivePersona={setActivePersona}
              currentUser={activeUser}
              isDemoMode={isDemoMode}
              onOpenAuth={handleOpenAuth}
              onEnterDemoRole={selectDemoRole}
              onLogout={handleLogout}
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
                currentUser={activeUser}
                isDemoMode={isDemoMode}
                notifications={activeNotifications}
                forecasts={activeForecasts}
                onGenerateForecast={handleGenerateForecast}
                forecastLoading={forecastLoading}
                listings={activeListings}
                loading={loading}
                onCreateListing={handleCreateListing}
                onAutoAllocate={handleAutoAllocate}
                onUpdateStatus={handleUpdateStatus}
                setShowCreateModal={setShowCreateModal}
                formatCountdown={formatCountdownParts}
              />
            </DashboardShell>
          </Suspense>
        )}

        {activePersona === 'ngo' && (activeUser || isDemoMode) && (
          <Suspense fallback={<ViewLoader />}>
            <DashboardShell
              persona="ngo"
              setActivePersona={setActivePersona}
              currentUser={activeUser}
              isDemoMode={isDemoMode}
              onOpenAuth={handleOpenAuth}
              onEnterDemoRole={selectDemoRole}
              onLogout={handleLogout}
              title="NGO Dispatch"
              subtitle="Review intelligent allocations, route ETAs, and claim surplus."
            >
              <NGODashboard
                currentUser={activeUser}
                isDemoMode={isDemoMode}
                notifications={activeNotifications}
                listings={activeListings}
                loading={loading}
                ngoTotalCapacity={activeNgoCapacity}
                onChangeNgoTotalCapacity={handleNgoCapacityChange}
                formatCountdown={formatCountdownParts}
                handleAutoAllocate={handleAutoAllocate}
                handleUpdateStatus={handleUpdateStatus}
              />
            </DashboardShell>
          </Suspense>
        )}

        {activePersona === 'admin' && activeUser?.role === 'admin' && (
          <Suspense fallback={<ViewLoader />}>
            <DashboardShell
              persona="admin"
              setActivePersona={setActivePersona}
              currentUser={activeUser}
              isDemoMode={isDemoMode}
              onOpenAuth={handleOpenAuth}
              onEnterDemoRole={selectDemoRole}
              onLogout={handleLogout}
              title="Admin Telemetry"
              subtitle="Platform metrics, partner approvals, active rescues, and audit trail."
            >
              <AdminDashboard
                listings={activeListings}
                loading={loading}
                isDemoMode={isDemoMode}
                partners={activePartners}
                onPartnerDecision={handlePartnerDecision}
                disputes={activeDisputes}
                onUpdateDispute={handleUpdateDispute}
                onAutoAllocate={handleAutoAllocate}
                onUpdateStatus={handleUpdateStatus}
                onResetDemo={handleResetDemo}
                formatCountdown={formatCountdownParts}
                auditLogs={activeAuditLogs}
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
