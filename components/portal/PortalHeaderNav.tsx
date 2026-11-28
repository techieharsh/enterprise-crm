'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Building2,
  ArrowLeft,
  Briefcase,
  CreditCard,
  LifeBuoy,
  LogOut,
  ChevronDown,
  Search,
  Check
} from 'lucide-react';

export interface OrgOption {
  id: string;
  name: string;
  tier?: string;
}

interface PortalHeaderNavProps {
  organizations: OrgOption[];
  sessionName?: string | null;
  sessionRole?: string;
  defaultOrgId?: string;
}

export function PortalHeaderNav({
  organizations,
  sessionName,
  sessionRole,
  defaultOrgId,
}: PortalHeaderNavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  // Active org from query parameter or fallback
  const activeOrgId = searchParams.get('orgId') || defaultOrgId || organizations[0]?.id;
  const currentOrg = organizations.find((o) => o.id === activeOrgId) || organizations[0];

  const handleSelectOrg = (orgId: string) => {
    setDropdownOpen(false);
    setSearchFilter('');
    const params = new URLSearchParams(searchParams.toString());
    params.set('orgId', orgId);
    router.push(`${pathname}?${params.toString()}`);
  };

  const getNavLink = (basePath: string) => {
    if (!activeOrgId) return basePath;
    return `${basePath}?orgId=${activeOrgId}`;
  };

  const filteredOrgs = organizations.filter((o) =>
    o.name.toLowerCase().includes(searchFilter.toLowerCase().trim())
  );

  const isDashboardActive = pathname === '/portal';
  const isInvoicesActive = pathname === '/portal/invoices';
  const isTicketsActive = pathname === '/portal/tickets';

  const userInitials = sessionName
    ? sessionName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'CL';

  return (
    <>
      {/* Top Client Portal Bar */}
      <header className="h-16 bg-slate-900 border-b border-slate-800 text-white px-4 sm:px-6 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-4 sm:gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700/80 px-3 py-1.5 rounded-lg border border-slate-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Return to Staff Workspace</span>
            <span className="sm:hidden">Staff</span>
          </Link>

          <div className="flex items-center gap-3 pl-3 sm:pl-4 border-l border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm border border-emerald-500/30">
              CP
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
                Client Service Portal
                <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-semibold">
                  Secure Client View
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                {organizations.length}+ Enterprise & Mid-Market Client Accounts
              </p>
            </div>
          </div>
        </div>

        {/* Client Account Selector & Session Info */}
        <div className="flex items-center gap-3">
          {/* Interactive Client Switcher */}
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
              title="Switch client view to preview account data"
            >
              <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-slate-400 hidden sm:inline">Viewing as Client:</span>
              <span className="font-semibold text-white max-w-[130px] sm:max-w-[180px] truncate">
                {currentOrg?.name || 'Select Client'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                  dropdownOpen ? 'rotate-180 text-emerald-400' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-white text-slate-800 border border-slate-200 rounded-xl shadow-2xl z-50 overflow-hidden text-xs animate-in fade-in zoom-in-95 duration-100">
                <div className="p-2 border-b border-slate-100 bg-slate-50">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      autoFocus
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      placeholder="Search client organization..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div className="text-[10px] text-slate-400 font-medium px-1 mt-1">
                    Showing {filteredOrgs.length} of {organizations.length} client accounts
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto divide-y divide-slate-50 p-1">
                  {filteredOrgs.length === 0 ? (
                    <div className="p-4 text-center text-slate-400">No organizations found</div>
                  ) : (
                    filteredOrgs.map((org) => {
                      const isSelected = org.id === currentOrg?.id;
                      return (
                        <button
                          key={org.id}
                          type="button"
                          onClick={() => handleSelectOrg(org.id)}
                          className={`w-full px-3 py-2 text-left rounded-lg flex items-center justify-between transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-50 text-emerald-900 font-bold'
                              : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="truncate pr-2">
                            <span className="block truncate">{org.name}</span>
                            {org.tier && (
                              <span className="text-[9px] text-slate-400 font-normal">
                                {org.tier.replace('_', ' ')}
                              </span>
                            )}
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
                {userInitials}
              </div>
              <div className="hidden md:block text-left text-xs leading-tight">
                <div className="font-semibold text-white">{sessionName || 'Client Contact'}</div>
                <div className="text-[10px] text-slate-400">Verified Client Access</div>
              </div>
            </div>

            <Link
              href="/api/auth/logout"
              title="Sign out of Client Portal"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs font-semibold"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden lg:inline">Logout</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Subnav for Client Portal with Context Preservation */}
      <nav className="bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 flex items-center gap-6 text-xs font-semibold text-slate-600 overflow-x-auto">
        <Link
          href={getNavLink('/portal')}
          className={`pb-1 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            isDashboardActive
              ? 'text-emerald-700 border-b-2 border-emerald-600 font-bold'
              : 'hover:text-slate-900 text-slate-600'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          Dashboard & Projects
        </Link>

        <Link
          href={getNavLink('/portal/invoices')}
          className={`pb-1 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            isInvoicesActive
              ? 'text-emerald-700 border-b-2 border-emerald-600 font-bold'
              : 'hover:text-slate-900 text-slate-600'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          Invoices & Payments
        </Link>

        <Link
          href={getNavLink('/portal/tickets')}
          className={`pb-1 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            isTicketsActive
              ? 'text-emerald-700 border-b-2 border-emerald-600 font-bold'
              : 'hover:text-slate-900 text-slate-600'
          }`}
        >
          <LifeBuoy className="w-4 h-4" />
          Support Desk
        </Link>
      </nav>
    </>
  );
}
