import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  HeartHandshake,
  Lock,
  Mail,
  ShieldCheck,
  User,
  Utensils,
} from 'lucide-react';
import { API_BASE, apiFetch, saveAuthSession } from '../utils/api';

function mapSessionUser(raw) {
  return {
    id: raw.id,
    role: raw.role,
    name: raw.full_name || raw.organization_name || raw.email,
    organization: raw.organization_name || raw.full_name || raw.email,
    email: raw.email,
    donorId: raw.donor_id || null,
    ngoId: raw.ngo_id || null,
    registrationNumber: raw.registration_number || null,
    verified: Boolean(raw.verified),
    totalCapacityMeals: raw.total_capacity_meals || null,
    currentCapacityMeals: raw.current_capacity_meals || null,
    authProvider: raw.auth_provider || 'email',
    isDemo: false,
  };
}

export default function AuthPage({
  initialMode = 'login',
  initialRole = 'donor',
  onAuthSuccess,
  onCancel,
}) {
  const [role, setRole] = useState(
    initialRole === 'ngo' || initialRole === 'admin' ? initialRole : 'donor'
  );
  const [mode, setMode] = useState(
    initialRole === 'admin' ? 'login' : initialMode === 'register' ? 'register' : 'login'
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [donorType, setDonorType] = useState('restaurant');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [address, setAddress] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [capacityMeals, setCapacityMeals] = useState('120');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    setErrorMsg('');
    if (nextRole === 'admin' && mode === 'register') {
      setMode('login');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'register') {
      if (role === 'admin') {
        setErrorMsg('Administrator accounts cannot be self-registered.');
        return;
      }
      if (!organizationName.trim() || organizationName.trim().length < 2) {
        setErrorMsg('Please enter your organization or kitchen name.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/api/v1/auth/register' : '/api/v1/auth/login';
      const payload =
        mode === 'register'
          ? {
              email: normalizedEmail,
              password,
              role,
              full_name: fullName.trim() || organizationName.trim(),
              organization_name: organizationName.trim(),
              donor_type: role === 'donor' ? donorType : undefined,
              registration_number:
                role === 'ngo' && registrationNumber.trim()
                  ? registrationNumber.trim()
                  : undefined,
              address: address.trim() || 'Sector 18, Civic Hub',
              contact_phone: contactPhone.trim() || undefined,
              total_capacity_meals:
                role === 'ngo' ? Math.max(10, parseInt(capacityMeals, 10) || 120) : 120,
            }
          : {
              email: normalizedEmail,
              password,
            };

      const res = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
        timeoutMs: 45000,
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('BACKEND_UNAVAILABLE');
      }

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.detail || 'Authentication failed. Please check your credentials.');
        return;
      }

      if (mode === 'login' && role === 'admin' && data.user?.role !== 'admin') {
        setErrorMsg(
          `This account belongs to a ${String(data.user?.role || 'partner').toUpperCase()} profile, not an Administrator.`
        );
        return;
      }

      const mappedUser = mapSessionUser(data.user);
      saveAuthSession({
        token: data.access_token,
        user: mappedUser,
        authMode: data.auth_mode || 'live_jwt',
      });

      if (onAuthSuccess) {
        onAuthSuccess(mappedUser, {
          isNewSignup: mode === 'register',
          authMode: data.auth_mode || 'live_jwt',
        });
      }
    } catch (err) {
      if (err?.message === 'BACKEND_UNAVAILABLE' || err?.name === 'AbortError' || err instanceof TypeError) {
        setErrorMsg(
          API_BASE
            ? `Cannot reach authentication server at ${API_BASE}. Check that the FastAPI backend is running.`
            : 'Authentication backend is not connected on this static preview. Start the FastAPI server locally or choose Interactive Demo from the Menu.'
        );
      } else {
        setErrorMsg('Could not complete authentication right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F2EC] dark:bg-stone-900 text-[#18241F] dark:text-stone-100 py-10 px-4 sm:px-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#3E4C45] hover:text-[#1B4332] dark:text-stone-300 dark:hover:text-white bg-[#ECE9DF] dark:bg-stone-800/80 px-4 py-2.5 min-h-[44px] rounded-full border border-[#1B4332]/20 dark:border-stone-700 transition-colors cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Back to ReServe Home
          </button>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#DCECE1] dark:bg-[#1B4332]/70 border border-[#1B4332]/20 dark:border-[#52B788]/30 text-[11px] font-bold text-[#1B4332] dark:text-[#74C69D]">
            <Lock className="w-3.5 h-3.5" />
            JWT Secured Session
          </span>
        </div>

        <div className="bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/20 dark:border-[#52B788]/30 rounded-[2rem] p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1B4332]/15 dark:border-stone-800 pb-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-display font-black text-[#18241F] dark:text-white">
                {mode === 'register' ? 'Register Organization' : 'Sign In to ReServe'}
              </h1>
              <p className="text-xs sm:text-sm text-[#495750] dark:text-stone-400 mt-1">
                {role === 'admin'
                  ? 'Verified administrator sign-in for network governance and partner approvals.'
                  : mode === 'register'
                  ? 'Create an authenticated kitchen or shelter account.'
                  : 'Sign in with your verified ReServe email and password.'}
              </p>
            </div>

            {role !== 'admin' && (
              <div className="inline-flex p-1 rounded-xl bg-[#E4E0D4] dark:bg-stone-900 border border-[#1B4332]/15 dark:border-stone-700 shrink-0 self-start">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg('');
                  }}
                  className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#1B4332] text-white'
                      : 'text-[#3E4C45] dark:text-stone-300 hover:text-[#18241F] dark:hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg('');
                  }}
                  className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[#1B4332] text-white'
                      : 'text-[#3E4C45] dark:text-stone-300 hover:text-[#18241F] dark:hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>

          {/* Role Picker */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'donor', label: 'Donor', icon: Utensils },
              { id: 'ngo', label: 'NGO Shelter', icon: HeartHandshake },
              { id: 'admin', label: 'Admin', icon: ShieldCheck },
            ].map((item) => {
              const Icon = item.icon;
              const selected = role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleRoleChange(item.id)}
                  className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#1B4332] text-white border-[#52B788]/50 shadow-sm'
                      : 'bg-[#E4E0D4] dark:bg-stone-900 text-[#3E4C45] dark:text-stone-300 border-[#1B4332]/15 dark:border-stone-700 hover:border-[#2D6A4F]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#FBEAE8] dark:bg-red-500/15 border border-red-300 dark:border-red-500/40 text-red-700 dark:text-red-200 text-xs font-medium leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === 'register' && role !== 'admin' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#5A6660] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Riya Kapoor"
                      className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#18241F] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-orgname"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5"
                  >
                    {role === 'ngo' ? 'NGO / Shelter Name *' : 'Kitchen / Business Name *'}
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[#5A6660] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-orgname"
                      type="text"
                      required
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder={role === 'ngo' ? 'e.g. Hope Haven Shelter' : 'e.g. Green Fork Bistro'}
                      className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#18241F] dark:text-white"
                    />
                  </div>
                </div>

                {role === 'donor' ? (
                  <div>
                    <label
                      htmlFor="auth-donor-type"
                      className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5"
                    >
                      Establishment Type
                    </label>
                    <select
                      id="auth-donor-type"
                      value={donorType}
                      onChange={(e) => setDonorType(e.target.value)}
                      className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 rounded-xl px-3.5 py-2.5 text-sm text-[#18241F] dark:text-white"
                    >
                      <option value="restaurant">Restaurant / Kitchen</option>
                      <option value="bakery">Bakery / Cafe</option>
                      <option value="hostel">Campus / Mess</option>
                      <option value="catering">Catering / Events</option>
                    </select>
                  </div>
                ) : (
                  <>
                    <div>
                      <label
                        htmlFor="auth-ngo-reg"
                        className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5"
                      >
                        Registration Number
                      </label>
                      <input
                        id="auth-ngo-reg"
                        type="text"
                        value={registrationNumber}
                        onChange={(e) => setRegistrationNumber(e.target.value)}
                        placeholder="e.g. NGO-2026-4410"
                        className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 rounded-xl px-3.5 py-2.5 text-sm text-[#18241F] dark:text-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="auth-ngo-cap"
                        className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5"
                      >
                        Meal Capacity
                      </label>
                      <input
                        id="auth-ngo-cap"
                        type="number"
                        min="10"
                        value={capacityMeals}
                        onChange={(e) => setCapacityMeals(e.target.value)}
                        className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 rounded-xl px-3.5 py-2.5 text-sm text-[#18241F] dark:text-white"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="auth-address"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5"
                  >
                    Street Address
                  </label>
                  <input
                    id="auth-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. 42 Market Street, Sector 18"
                    className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 rounded-xl px-3.5 py-2.5 text-sm text-[#18241F] dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-phone"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5"
                  >
                    Contact Phone
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 rounded-xl px-3.5 py-2.5 text-sm text-[#18241F] dark:text-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5"
              >
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#5A6660] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    role === 'admin'
                      ? 'admin@reserve.local'
                      : role === 'ngo'
                      ? 'shelter@organization.org'
                      : 'kitchen@business.com'
                  }
                  className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#18241F] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mb-1.5"
              >
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#5A6660] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password (min 6 characters)"
                  className="w-full min-h-[44px] bg-[#F5F3EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-stone-700 focus:border-[#52B788] focus:outline-none rounded-xl pl-10 pr-12 py-2.5 text-sm text-[#18241F] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5A6660] hover:text-[#18241F] dark:hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] py-3.5 px-5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] disabled:opacity-60 border border-[#52B788]/40 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              <span>
                {submitting
                  ? mode === 'register'
                    ? 'Creating Account...'
                    : 'Signing In...'
                  : mode === 'register'
                  ? `Create ${role === 'ngo' ? 'NGO' : 'Donor'} Account`
                  : `Sign In as ${role === 'admin' ? 'Administrator' : role === 'ngo' ? 'NGO' : 'Donor'}`}
              </span>
              <ArrowRight className="w-4 h-4 text-[#52B788]" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
