'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Building2, 
  Search, 
  ShieldCheck, 
  ExternalLink,
  LogOut,
  ChevronDown,
  UserCheck
} from 'lucide-react';

interface NavbarProps {
  currentRole?: string;
  currentUserName?: string;
}

export function Navbar({ currentRole = 'SUPER_ADMIN', currentUserName = 'Alex Vance' }: NavbarProps) {
  const router = useRouter();

  const handleRoleSwitch = async (roleEmail: string) => {
    try {
      await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: roleEmail }),
      });
      router.refresh();
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch (e) {
      window.location.href = '/login';
    }
  };

  return (
    <header className="h-16 border-b border-slate-200 bg-white sticky top-0 z-30 px-6 flex items-center justify-between shadow-sm">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-slate-900 tracking-tight text-base leading-none flex items-center gap-2">
              Enterprise CRM
              <span className="text-[10px] font-semibold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full uppercase tracking-wider">
                v2.0
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">50 Team Members • 105+ Active Clients</p>
          </div>
        </Link>

        {/* Global Quick Search */}
        <div className="relative hidden md:block w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text" 
            placeholder="Search clients, deals, projects, tickets..." 
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-100/80 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all text-slate-800"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Client Portal Direct Switcher Button */}
        <Link
          href="/portal"
          className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-lg shadow-sm shadow-emerald-600/20 transition-all"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Switch to Client Portal</span>
          <span className="bg-emerald-800/40 px-1.5 py-0.5 rounded text-[10px]">100+ Clients</span>
        </Link>

        {/* Quick Role Switcher */}
        <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs">
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          <span className="text-slate-500">Switch Role:</span>
          <select 
            aria-label="Active Team Role Switcher"
            defaultValue="alex.vance@company.com"
            onChange={(e) => handleRoleSwitch(e.target.value)}
            className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer"
          >
            <option value="alex.vance@company.com">Alex Vance (CEO / Super Admin)</option>
            <option value="sarah.j@company.com">Sarah Jenkins (VP of Sales)</option>
            <option value="michael.c@company.com">Dr. Michael Chen (Delivery Lead)</option>
            <option value="amanda.c@company.com">Amanda Cooper (Customer Success)</option>
            <option value="robert.t@company.com">Robert Thorne (Finance & Billing)</option>
          </select>
        </div>

        {/* User Pill & Logout */}
        <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-slate-800 text-white font-medium text-xs flex items-center justify-center">
              AV
            </div>
            <div className="hidden lg:block text-left text-xs leading-tight">
              <div className="font-semibold text-slate-800">{currentUserName}</div>
              <div className="text-[10px] text-slate-500">Active Staff Session</div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Log out of session"
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors flex items-center gap-1 text-xs font-semibold"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
