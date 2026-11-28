'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Building2, 
  Search, 
  ShieldCheck, 
  ExternalLink,
  LogOut,
  Bell,
  CheckCircle2,
  TrendingUp,
  Sparkles,
  Command,
  X,
  KanbanSquare,
  Briefcase,
  CreditCard,
  LifeBuoy,
  Users,
  Loader2,
  ArrowRight,
  KeyRound
} from 'lucide-react';
import { UserRole, ROLE_CONFIGS } from '@/lib/permissions';
import { ChangePasswordModal } from '@/components/auth/ChangePasswordModal';

interface NavbarProps {
  currentRole?: string;
  currentUserName?: string;
  currentUserEmail?: string;
  currentUserTitle?: string;
}

interface SearchResults {
  accounts: { id: string; name: string; tier: string; industry?: string; city?: string }[];
  deals: { id: string; title: string; value: number; stage?: { name: string }; organization?: { name: string } }[];
  projects: { id: string; name: string; code: string; status: string; organization?: { name: string } }[];
  invoices: { id: string; invoiceNumber: string; totalAmount: number; status: string; organization?: { name: string } }[];
  tickets: { id: string; ticketNumber: string; subject: string; priority: string; status: string; organization?: { name: string } }[];
  team: { id: string; name: string; email: string; role: string; title?: string }[];
}

export function Navbar({ 
  currentRole = 'SUPER_ADMIN', 
  currentUserName = 'Alex Vance',
  currentUserEmail = 'alex.vance@company.com',
  currentUserTitle,
}: NavbarProps) {
  const router = useRouter();
  
  // Notification popover state
  const [showNotifications, setShowNotifications] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const notifRef = useRef<HTMLDivElement>(null);

  // Role switcher state
  const [selectedEmail, setSelectedEmail] = useState(currentUserEmail);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  // Search state
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResults>({
    accounts: [],
    deals: [],
    projects: [],
    invoices: [],
    tickets: [],
    team: [],
  });
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Sync selected email when currentUserEmail changes
  useEffect(() => {
    if (currentUserEmail) {
      setSelectedEmail(currentUserEmail);
    }
  }, [currentUserEmail]);

  // Global shortcut (Cmd+K / Ctrl+K) to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setShowNotifications(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close notifications and search dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search query
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setResults({
        accounts: [],
        deals: [],
        projects: [],
        invoices: [],
        tickets: [],
        team: [],
      });
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
        }
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleRoleSwitch = async (roleEmail: string) => {
    setSelectedEmail(roleEmail);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: roleEmail }),
      });
      if (res.ok) {
        window.location.reload();
      }
    } catch (e) {
      console.error('Role switch error:', e);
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

  // Compute initials dynamically
  const initials = (currentUserName || 'User')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  // Role subtitle dynamically
  const roleLabel = ROLE_CONFIGS[currentRole as UserRole]?.label || 'Super Admin';
  const displayTitle = currentUserTitle || (currentRole === 'SUPER_ADMIN' ? 'Super Admin' : roleLabel);

  const notifications = [
    {
      id: 1,
      title: 'Deal Won: Cloud Migration Retainer',
      description: 'Acme Corp contract marked as Closed Won ($120,000 ARR)',
      time: '12m ago',
      icon: TrendingUp,
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      id: 2,
      title: 'Payment Received: #INV-2026-089',
      description: 'Apex Global Technologies settled $45,000 monthly retainer',
      time: '34m ago',
      icon: CheckCircle2,
      color: 'text-blue-600 bg-blue-50',
    },
    {
      id: 3,
      title: 'Automated SLA Audit Cleared',
      description: 'Zero unresolved SLA tickets for Tier 1 Enterprise clients',
      time: '1h ago',
      icon: ShieldCheck,
      color: 'text-purple-600 bg-purple-50',
    },
  ];

  const totalResultsCount =
    results.accounts.length +
    results.deals.length +
    results.projects.length +
    results.invoices.length +
    results.tickets.length +
    results.team.length;

  return (
    <>
      <header className="h-16 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl sticky top-0 z-40 px-4 sm:px-6 flex items-center justify-between shadow-premium transition-all">
      {/* Brand & Search */}
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-glow-blue transition-transform duration-300 group-hover:scale-105">
            <Building2 className="w-5 h-5 transition-transform duration-300 group-hover:rotate-6" />
          </div>
          <div>
            <div className="font-extrabold text-slate-900 tracking-tight text-base leading-none flex items-center gap-2">
              Enterprise CRM
              <span className="text-[10px] font-bold bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-2 py-0.5 rounded-full uppercase tracking-wider shadow-2xs">
                PRO v2.5
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>50 Team</span>
              <span>•</span>
              <span>105+ Active Clients</span>
            </div>
          </div>
        </Link>

        {/* Global Quick Search with Command Palette */}
        <div className="relative hidden md:block w-80 lg:w-96" ref={searchContainerRef}>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              ref={searchInputRef}
              type="text" 
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!isSearchOpen) setIsSearchOpen(true);
              }}
              onFocus={() => setIsSearchOpen(true)}
              placeholder="Search accounts, deals, projects, invoices..." 
              className="w-full pl-9 pr-14 py-2 text-xs bg-slate-100/90 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all text-slate-800 placeholder:text-slate-400 shadow-2xs"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setResults({ accounts: [], deals: [], projects: [], invoices: [], tickets: [], team: [] });
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded shadow-2xs pointer-events-none">
                <Command className="w-2.5 h-2.5" />
                <span>K</span>
              </div>
            )}
          </div>

          {/* Search Dropdown / Quick Palette */}
          {isSearchOpen && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200/90 py-2 z-50 animate-in fade-in zoom-in-95 duration-150 max-h-96 overflow-y-auto">
              {isSearching && (
                <div className="p-4 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span>Searching CRM database...</span>
                </div>
              )}

              {/* When no query is entered, display quick navigation shortcuts */}
              {!searchQuery.trim() && (
                <div className="p-2 space-y-1">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Quick Navigation
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <Link
                      href="/deals"
                      onClick={() => setIsSearchOpen(false)}
                      className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <KanbanSquare className="w-3.5 h-3.5 text-blue-600" />
                      <span>Deals & Pipeline</span>
                    </Link>
                    <Link
                      href="/accounts"
                      onClick={() => setIsSearchOpen(false)}
                      className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Client Accounts</span>
                    </Link>
                    <Link
                      href="/projects"
                      onClick={() => setIsSearchOpen(false)}
                      className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Client Projects</span>
                    </Link>
                    <Link
                      href="/invoices"
                      onClick={() => setIsSearchOpen(false)}
                      className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-amber-600" />
                      <span>Invoices & Billing</span>
                    </Link>
                    <Link
                      href="/tickets"
                      onClick={() => setIsSearchOpen(false)}
                      className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <LifeBuoy className="w-3.5 h-3.5 text-rose-600" />
                      <span>Helpdesk Tickets</span>
                    </Link>
                    <Link
                      href="/team"
                      onClick={() => setIsSearchOpen(false)}
                      className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                    >
                      <Users className="w-3.5 h-3.5 text-violet-600" />
                      <span>50 Team Members</span>
                    </Link>
                  </div>
                </div>
              )}

              {/* Search Results Display */}
              {searchQuery.trim().length >= 2 && !isSearching && (
                <div>
                  {totalResultsCount === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs">
                      No accounts, deals, or records found matching "{searchQuery}"
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 text-xs">
                      {/* Accounts */}
                      {results.accounts.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                            <span>Client Accounts</span>
                            <span className="text-slate-400 font-normal">{results.accounts.length} found</span>
                          </div>
                          {results.accounts.map((acc) => (
                            <Link
                              key={acc.id}
                              href="/accounts"
                              onClick={() => setIsSearchOpen(false)}
                              className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                <span className="font-semibold truncate">{acc.name}</span>
                                {acc.industry && (
                                  <span className="text-[10px] text-slate-400">({acc.industry})</span>
                                )}
                              </div>
                              <span className="text-[10px] font-mono text-slate-400">{acc.city || 'Tier 1'}</span>
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Deals */}
                      {results.deals.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                            <span>Deals & Pipeline</span>
                            <span className="text-slate-400 font-normal">{results.deals.length} found</span>
                          </div>
                          {results.deals.map((deal) => (
                            <Link
                              key={deal.id}
                              href="/deals"
                              onClick={() => setIsSearchOpen(false)}
                              className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <KanbanSquare className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                <span className="font-semibold truncate">{deal.title}</span>
                                {deal.organization?.name && (
                                  <span className="text-[10px] text-slate-400">· {deal.organization.name}</span>
                                )}
                              </div>
                              <span className="text-[10px] font-bold text-emerald-600">
                                ${(deal.value || 0).toLocaleString()}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Projects */}
                      {results.projects.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                            <span>Client Projects</span>
                            <span className="text-slate-400 font-normal">{results.projects.length} found</span>
                          </div>
                          {results.projects.map((proj) => (
                            <Link
                              key={proj.id}
                              href="/projects"
                              onClick={() => setIsSearchOpen(false)}
                              className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <Briefcase className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                <span className="font-semibold truncate">{proj.name}</span>
                                <span className="text-[10px] font-mono text-slate-400">[{proj.code}]</span>
                              </div>
                              <span className="text-[10px] font-semibold text-slate-500 uppercase">{proj.status}</span>
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Invoices */}
                      {results.invoices.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                            <span>Invoices & Billing</span>
                            <span className="text-slate-400 font-normal">{results.invoices.length} found</span>
                          </div>
                          {results.invoices.map((inv) => (
                            <Link
                              key={inv.id}
                              href="/invoices"
                              onClick={() => setIsSearchOpen(false)}
                              className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <CreditCard className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                <span className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</span>
                                {inv.organization?.name && (
                                  <span className="text-[10px] text-slate-400">· {inv.organization.name}</span>
                                )}
                              </div>
                              <span className="text-[10px] font-bold text-slate-700">
                                ${(inv.totalAmount || 0).toLocaleString()}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Tickets */}
                      {results.tickets.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                            <span>Helpdesk Tickets</span>
                            <span className="text-slate-400 font-normal">{results.tickets.length} found</span>
                          </div>
                          {results.tickets.map((t) => (
                            <Link
                              key={t.id}
                              href="/tickets"
                              onClick={() => setIsSearchOpen(false)}
                              className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <LifeBuoy className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                <span className="font-mono text-[10px] text-slate-500 font-bold">{t.ticketNumber}</span>
                                <span className="font-semibold truncate">{t.subject}</span>
                              </div>
                              <span className="text-[10px] font-semibold text-rose-600 uppercase">{t.priority}</span>
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Team */}
                      {results.team.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                            <span>Team Members</span>
                            <span className="text-slate-400 font-normal">{results.team.length} found</span>
                          </div>
                          {results.team.map((user) => (
                            <Link
                              key={user.id}
                              href="/team"
                              onClick={() => setIsSearchOpen(false)}
                              className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800 transition-colors"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <Users className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                                <span className="font-semibold">{user.name}</span>
                                <span className="text-[10px] text-slate-400">{user.email}</span>
                              </div>
                              <span className="text-[10px] text-slate-500">{user.title || user.role}</span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Client Portal Direct Switcher Button */}
        <Link
          href="/portal"
          className="flex items-center gap-2 text-xs font-semibold px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl shadow-glow-emerald hover:shadow-lg transition-all duration-200 transform hover:-translate-y-0.5"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Client Portal</span>
          <span className="bg-emerald-800/40 px-1.5 py-0.5 rounded text-[10px] font-mono">105</span>
        </Link>

        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setHasUnread(false);
            }}
            aria-label="View system notifications"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 relative transition-colors border border-transparent hover:border-slate-200 cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {hasUnread && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white animate-pulse" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-premium border border-slate-200/90 py-3 z-50 animate-slide-down">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">Live Executive Alerts</span>
                  <span className="text-[10px] font-semibold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                    3 New
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {notifications.map((notif) => {
                  const Icon = notif.icon;
                  return (
                    <div key={notif.id} className="p-3.5 hover:bg-slate-50/80 transition-colors flex items-start gap-3">
                      <div className={`p-2 rounded-lg shrink-0 ${notif.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">{notif.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{notif.description}</div>
                        <div className="text-[10px] text-slate-400 mt-1">{notif.time}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-4 pt-2 border-t border-slate-100 text-center">
                <Link
                  href="/audit"
                  onClick={() => setShowNotifications(false)}
                  className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 flex items-center justify-center gap-1"
                >
                  <span>View Full Audit & Compliance Log</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Quick Role Switcher */}
        <div className="hidden lg:flex items-center gap-2 bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-xl text-xs shadow-2xs">
          <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
          <span className="text-slate-400 font-medium">Role:</span>
          <select 
            aria-label="Active Team Role Switcher"
            value={selectedEmail}
            onChange={(e) => handleRoleSwitch(e.target.value)}
            className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer pr-1"
          >
            <option value="alex.vance@company.com">Alex Vance (CEO / Super Admin)</option>
            <option value="sarah.j@company.com">Sarah Jenkins (VP of Sales)</option>
            <option value="michael.c@company.com">Dr. Michael Chen (Delivery Lead)</option>
            <option value="amanda.c@company.com">Amanda Cooper (Customer Success)</option>
            <option value="robert.t@company.com">Robert Thorne (Finance & Billing)</option>
          </select>
        </div>

        {/* User Pill & Logout */}
        <div className="flex items-center gap-3 pl-2 sm:pl-3 border-l border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-slate-900 to-slate-700 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                {initials}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
            </div>
            <div className="hidden xl:block text-left text-xs leading-tight">
              <div className="font-bold text-slate-900">{currentUserName}</div>
              <div className="text-[10px] text-slate-400 font-medium truncate max-w-[140px]" title={displayTitle}>
                {displayTitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setChangePasswordOpen(true)}
            title="Change / Update Password"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer border border-slate-200/60"
          >
            <KeyRound className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden md:inline">Password</span>
          </button>

          <button
            onClick={handleLogout}
            title="Log out of session"
            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden md:inline">Exit</span>
          </button>
        </div>
      </div>
    </header>

    <ChangePasswordModal
      isOpen={changePasswordOpen}
      onClose={() => setChangePasswordOpen(false)}
      userEmail={currentUserEmail}
      userName={currentUserName}
    />
  </>
  );
}
