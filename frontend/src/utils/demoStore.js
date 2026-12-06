import { createSampleForecasts, createSampleListings } from '../data/mockReServeData';
import { INITIAL_DISPUTES, INITIAL_PENDING_PARTNERS } from '../data/adminMockData';

const DEMO_STATE_KEY = 'reserve_presentation_demo_v1';

export const DEMO_USERS = {
  donor: {
    id: 'demo-donor',
    role: 'donor',
    name: 'Chef Riya Kapoor',
    organization: 'Green Fork Bistro & Cafe',
    email: 'greenbistro@reserve.local',
    verified: true,
    provider: 'Demo Access',
    isDemo: true,
  },
  ngo: {
    id: 'demo-ngo',
    role: 'ngo',
    name: 'Meera Nair',
    organization: 'Hope Haven Shelter & Kitchen',
    email: 'hopehaven@reserve.local',
    registrationNumber: 'NGO-2022-8812',
    verified: true,
    totalCapacityMeals: 150,
    currentCapacityMeals: 125,
    provider: 'Demo Access',
    isDemo: true,
  },
  admin: {
    id: 'demo-admin',
    role: 'admin',
    name: 'ReServe Ops Lead',
    organization: 'ReServe Network Ops',
    email: 'admin@reserve.local',
    verified: true,
    provider: 'Demo Access',
    isDemo: true,
  },
};

export function createInitialDemoState() {
  const now = Date.now();
  const baseListings = createSampleListings(now).map((item, idx) => ({
    ...item,
    handover_code: item.handover_code || `RS-${3100 + idx}`,
  }));

  return {
    activePersona: 'landing',
    hasVisitedDashboard: false,
    currentUser: null,
    ngoTotalCapacity: 150,
    listings: baseListings,
    forecasts: createSampleForecasts(now),
    partners: INITIAL_PENDING_PARTNERS.map((p) => ({ ...p })),
    disputes: INITIAL_DISPUTES.map((d) => ({ ...d })),
    notifications: [
      {
        id: 'notif-1',
        type: 'urgent',
        title: 'Urgent perishability alert',
        message: 'Dal Tadka, Rice & Phulkas (45 meals) expires soon — AI dispatch ready.',
        time: 'Just now',
      },
      {
        id: 'notif-2',
        type: 'match',
        title: 'AI route verified',
        message: 'Paneer Butter Masala batch assigned to Hope Haven Shelter & Kitchen.',
        time: '12m ago',
      },
    ],
    auditLogs: [
      {
        id: 'audit-seed-1',
        actor_email: 'admin@reserve.local',
        actor_role: 'admin',
        action: 'demo_initialized',
        target_type: 'system',
        target_id: 'reserve_demo',
        detail: 'Initialized local presentation demo dataset with kitchens, NGOs, and rescues.',
        created_at: new Date(now - 15 * 60000).toISOString(),
      },
    ],
  };
}

export function loadDemoState() {
  try {
    const raw = window.sessionStorage.getItem(DEMO_STATE_KEY);
    if (!raw) {
      const fresh = createInitialDemoState();
      saveDemoState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.listings) || !Array.isArray(parsed.forecasts)) {
      const fresh = createInitialDemoState();
      saveDemoState(fresh);
      return fresh;
    }
    return parsed;
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state) {
  try {
    window.sessionStorage.setItem(DEMO_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private-browsing errors
  }
}

export function resetDemoState(preserveRole = 'admin') {
  try {
    window.sessionStorage.removeItem(DEMO_STATE_KEY);
    window.localStorage.removeItem('reserve_auth_token');
    window.localStorage.removeItem('reserve_auth_user');
    window.localStorage.removeItem('reserve_auth_mode');
  } catch {
    // Ignore storage errors
  }
  const fresh = createInitialDemoState();
  if (preserveRole && DEMO_USERS[preserveRole]) {
    fresh.currentUser = { ...DEMO_USERS[preserveRole] };
    fresh.activePersona = preserveRole;
    fresh.hasVisitedDashboard = true;
  }
  saveDemoState(fresh);
  return fresh;
}
