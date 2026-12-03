'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FEATURES } from '@/lib/features';
import { validateLoginForm, hasErrors, FieldErrors } from '@/lib/validation';
import { FormFieldError, RequiredMark } from '@/components/ui/FormFieldError';
import { notifyAuthChange } from '@/components/auth/SessionGuard';
import {
  Building2,
  ShieldCheck,
  Users,
  ArrowRight,
  Lock,
  Mail,
  CheckCircle2,
  Briefcase,
  KeyRound,
  Eye,
  EyeOff
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'staff' | 'client'>('staff');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<'email' | 'password'>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const reason = params.get('reason');
      if (params.get('passwordChanged') === '1') {
        setNotice('Your password has been updated and you were signed out. Please log in with your new password.');
      } else if (reason === 'idle_timeout') {
        setNotice('Your session timed out due to inactivity or device sleep/screen lock. Please sign in again.');
      } else if (reason === 'session_expired' || reason === 'expired') {
        setNotice('Your session has expired. Please sign in again to continue.');
      } else if (reason === 'logged_out') {
        setNotice('You have been signed out securely.');
      }
    }
  }, []);

  const staffProfiles = [
    { name: 'Alex Vance', email: 'alex.vance@company.com', role: 'Super Admin', dept: 'Executive / CEO', color: 'from-blue-600 to-indigo-600' },
    { name: 'Sarah Jenkins', email: 'sarah.j@company.com', role: 'Sales Manager', dept: 'VP of Sales', color: 'from-emerald-600 to-teal-600' },
    { name: 'Dr. Michael Chen', email: 'michael.c@company.com', role: 'Project Manager', dept: 'Director of Delivery', color: 'from-purple-600 to-pink-600' },
    { name: 'Amanda Cooper', email: 'amanda.c@company.com', role: 'Support Agent', dept: 'Head of Customer Success', color: 'from-amber-500 to-orange-600' },
    { name: 'Robert Thorne', email: 'robert.t@company.com', role: 'Finance Admin', dept: 'VP of Finance & Billing', color: 'from-slate-700 to-slate-900' },
  ];

  const clientProfiles = [
    { name: 'Radhika Hospital Contact', email: 'radhikahospital33@gmail.com', company: 'Radhika Hospital (Mid-Market Tier 2)' },
    { name: 'Apex Technologies Contact', email: 'david.smith@apextechnologies.com', company: 'Apex Technologies (Enterprise Tier 1)' },
    { name: 'Vanguard Labs Contact', email: 'sarah.johnson@vanguardlabs.com', company: 'Vanguard Labs (Mid-Market Tier 2)' },
    { name: 'Omni Cloud Contact', email: 'jennifer.williams@omnicloud.com', company: 'Omni Cloud Systems (Enterprise Tier 1)' },
  ];

  const handleLogin = async (
    targetEmail: string,
    explicitPassword?: string,
    isDemoQuickLogin?: boolean
  ) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const payload: { email: string; password?: string; isDemoQuickLogin?: boolean } = {
        email: targetEmail,
      };
      if (explicitPassword !== undefined) {
        payload.password = explicitPassword;
      }
      if (isDemoQuickLogin) {
        payload.isDemoQuickLogin = true;
      }
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.requirePassword) {
          setEmail(targetEmail);
          setPassword('');
        }
        throw new Error(data.error || 'Failed to authenticate');
      }

      notifyAuthChange('login', data.user?.id, data.user?.role);
      router.push(data.redirectUrl || '/');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex flex-col items-center justify-center p-4 sm:p-6 text-slate-100">
      <div className="w-full max-w-xl">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <img
            src="/tishha-logo.jpg"
            alt="Tishha Consultants LLP"
            className="w-20 h-20 rounded-full object-cover mx-auto border-2 border-white/80 shadow-xl mb-4 bg-white"
          />
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Tishha Consultants LLP
          </h1>
          <p className="text-sm text-slate-300 mt-1.5">
            CRM &amp; Client Portal
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-900">
          {/* Tab Selector */}
          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 text-xs font-bold">
            <button
              onClick={() => { setTab('staff'); setError(null); setFieldErrors({}); }}
              className={`py-3.5 px-4 flex items-center justify-center gap-2 border-b-2 transition-all ${tab === 'staff'
                  ? 'border-blue-600 text-blue-700 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
            >
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Staff Login</span>
            </button>
            <button
              onClick={() => { setTab('client'); setError(null); setFieldErrors({}); }}
              className={`py-3.5 px-4 flex items-center justify-center gap-2 border-b-2 transition-all ${tab === 'client'
                  ? 'border-emerald-600 text-emerald-700 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
            >
              <Briefcase className="w-4 h-4 text-emerald-600" />
              <span>Client Portal</span>
            </button>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {notice && (
              <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-4 py-3 rounded-xl text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            {error && (
              <div className="bg-red-50 text-red-700 border border-red-200 px-4 py-3 rounded-xl text-xs font-medium">
                {error}
              </div>
            )}

            {/* Direct Credentials Form */}
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                const errs = validateLoginForm({ email, password });
                setFieldErrors(errs);
                if (hasErrors(errs)) return;
                handleLogin(email, password);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {tab === 'staff' ? 'Staff Work Email' : 'Client Representative Email'}
                  <RequiredMark />
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    aria-invalid={Boolean(fieldErrors.email)}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder={tab === 'staff' ? 'e.g. alex.vance@company.com' : 'e.g. david.smith@apextechnologies.com'}
                    className={`w-full pl-9 pr-4 py-2.5 text-xs bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:bg-white text-slate-800 ${
                      fieldErrors.email ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                </div>
                <FormFieldError message={fieldErrors.email} />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Password
                    <RequiredMark />
                  </label>
                  {FEATURES.demoQuickLogin && (
                    <span className="text-[10px] text-slate-400 font-medium">Default: demo123</span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    aria-invalid={Boolean(fieldErrors.password)}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                    }}
                    placeholder="Enter your password"
                    className={`w-full pl-9 pr-10 py-2.5 text-xs bg-slate-50 border rounded-xl focus:outline-none focus:ring-2 focus:bg-white text-slate-800 ${
                      fieldErrors.password ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:ring-blue-500/20'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <FormFieldError message={fieldErrors.password} />
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 rounded-xl font-bold text-xs text-white shadow-md transition-all flex items-center justify-center gap-2 ${
                  tab === 'staff'
                    ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/25'
                    : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/25'
                }`}
              >
                {loading ? 'Authenticating...' : tab === 'staff' ? 'Sign In to Staff Workspace' : 'Sign In to Client Portal'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick 1-Click Role Switch / Demo Logins */}
            {FEATURES.demoQuickLogin && (
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-3 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                  1-Click Demo Profiles ({tab === 'staff' ? 'Staff Roles' : 'Sample Clients'})
                </span>
                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-normal">
                  Pre-configured
                </span>
              </div>

              <div className="space-y-2">
                {tab === 'staff' ? (
                  staffProfiles.map((p) => (
                    <button
                      key={p.email}
                      type="button"
                      onClick={() => handleLogin(p.email, undefined, true)}
                      disabled={loading}
                      className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition-all flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg bg-gradient-to-tr ${p.color} text-white font-bold text-xs flex items-center justify-center flex-shrink-0`}>
                          {p.name.split(' ').map((n) => n[0]).join('')}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                            {p.name}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {p.dept} • <span className="font-semibold text-slate-700">{p.role}</span>
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                        Login →
                      </span>
                    </button>
                  ))
                ) : (
                  clientProfiles.map((cp) => (
                    <button
                      key={cp.email}
                      type="button"
                      onClick={() => handleLogin(cp.email, undefined, true)}
                      disabled={loading}
                      className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition-all flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-600 text-white font-bold text-xs flex items-center justify-center flex-shrink-0">
                          {cp.name.split(' ').map((n) => n[0]).join('')}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                            {cp.company}
                          </div>
                          <div className="text-[10px] text-slate-500">{cp.name}</div>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity">
                        Portal →
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
            )}
          </div>
        </div>

        <div className="text-center text-xs text-slate-500 mt-6">
          Enterprise Access Control & Session Security Engine
        </div>
      </div>
    </div>
  );
}
