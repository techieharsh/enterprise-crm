'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Building2,
  Search,
  ShieldCheck,
  ExternalLink,
  LogOut,
  Bell,
  CheckCircle2,
  TrendingUp,
  Command,
  X,
  KanbanSquare,
  Briefcase,
  CreditCard,
  LifeBuoy,
  Users,
  Users2,
  Loader2,
  ArrowRight,
  KeyRound,
  Menu,
  ChevronDown,
  Plus,
} from 'lucide-react';
import { UserRole, ROLE_CONFIGS } from '@/lib/permissions';
import { FEATURES } from '@/lib/features';
import { ChangePasswordModal } from '@/components/auth/ChangePasswordModal';
import { ThemeColorPicker } from '@/components/theme/ThemeColorPicker';
import { notifyAuthChange } from '@/components/auth/SessionGuard';

interface NavbarProps {
  currentRole?: string;
  currentUserName?: string;
  currentUserEmail?: string;
  currentUserTitle?: string;
  onOpenMobileMenu?: () => void;
}

interface SearchResults {
  accounts: { id: string; name: string; tier: string; industry?: string; city?: string }[];
  deals: { id: string; title: string; value: number; stage?: { name: string }; organization?: { name: string } }[];
  projects: { id: string; name: string; code: string; status: string; organization?: { name: string } }[];
  invoices: { id: string; invoiceNumber: string; totalAmount: number; status: string; organization?: { name: string } }[];
  tickets: { id: string; ticketNumber: string; subject: string; priority: string; status: string; organization?: { name: string } }[];
  team: { id: string; name: string; email: string; role: string; title?: string }[];
}

const EMPTY_RESULTS: SearchResults = {
  accounts: [],
  deals: [],
  projects: [],
  invoices: [],
  tickets: [],
  team: [],
};

export function Navbar({
  currentRole = 'SUPER_ADMIN',
  currentUserName = 'Alex Vance',
  currentUserEmail = 'alex.vance@company.com',
  currentUserTitle,
  onOpenMobileMenu,
}: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState(currentUserEmail);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResults>(EMPTY_RESULTS);

  const notifRef = useRef<HTMLDivElement>(null);
  const quickCreateRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const pageTitleMap: Record<string, string> = {
    '/': 'Dashboard',
    '/leads': 'Leads',
    '/accounts': 'Clients',
    '/deals': 'Deals Pipeline',
    '/activities': 'Activities',
    '/projects': 'Projects',
    '/contracts': 'Contracts & Proposals',
    '/invoices': 'Invoices',
    '/team': 'Team & Access',
    '/audit': 'Audit Log',
    '/timesheets': 'Timesheets',
    '/tickets': 'Support Desk',
    '/campaigns': 'Campaigns',
    '/workflows': 'Automations',
  };
  const currentPageTitle = pageTitleMap[pathname] || 'CRM Workspace';

  useEffect(() => {
    if (currentUserEmail) {
      setSelectedEmail(currentUserEmail);
    }
  }, [currentUserEmail]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setShowNotifications(false);
        setShowQuickCreate(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setShowNotifications(false);
      }
      if (quickCreateRef.current && !quickCreateRef.current.contains(target)) {
        setShowQuickCreate(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setIsSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setResults(EMPTY_RESULTS);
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
    } catch {
      // ignore network error and still redirect to login
    }
    notifyAuthChange('logout');
    window.location.replace('/login');
  };

  const initials = (currentUserName || 'User')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const roleLabel = ROLE_CONFIGS[currentRole as UserRole]?.label.split('/')[0].trim() || 'Super Admin';
  const displayTitle = currentUserTitle || roleLabel;

  const notifications = [
    {
      id: 1,
      title: 'Deal Won: Cloud Migration Retainer',
      description: 'Acme Corp marked as Closed Won ($120,000)',
      time: '12m ago',
      icon: TrendingUp,
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      id: 2,
      title: 'Payment Received: #INV-2026-089',
      description: 'Apex Global Technologies paid $45,000 invoice',
      time: '34m ago',
      icon: CheckCircle2,
      color: 'text-blue-600 bg-blue-50',
    },
    ...(FEATURES.tickets
      ? [
          {
            id: 3,
            title: 'SLA Check Cleared',
            description: 'Zero overdue tickets for Tier 1 clients',
            time: '1h ago',
            icon: ShieldCheck,
            color: 'text-purple-600 bg-purple-50',
          },
        ]
      : [
          {
            id: 3,
            title: 'Contract Ready for Review',
            description: 'Enterprise MSA renewal awaiting signature',
            time: '1h ago',
            icon: ShieldCheck,
            color: 'text-purple-600 bg-purple-50',
          },
        ]),
  ];

  const totalResultsCount =
    results.accounts.length +
    results.deals.length +
    results.projects.length +
    results.invoices.length +
    (FEATURES.tickets ? results.tickets.length : 0) +
    results.team.length;

  return (
    <>
      <header className="h-16 border-b border-slate-200/80 bg-white/95 backdrop-blur-md sticky top-0 z-40 px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Mobile Menu Toggle & Page Context */}
        <div className="flex items-center gap-3 sm:gap-5 min-w-0 flex-1">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-2.5 shrink-0">
            <img
              src="/tishha-logo.jpg"
              alt="Tishha Consultants LLP"
              className="w-8 h-8 rounded-full object-cover border border-slate-200 bg-white shadow-xs lg:hidden"
            />
            <span className="font-bold text-slate-900 tracking-tight text-base whitespace-nowrap">
              {currentPageTitle}
            </span>
          </div>

          {/* Global Quick Search */}
          <div className="relative flex-1 max-w-md mx-auto hidden md:block" ref={searchContainerRef}>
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
                placeholder="Search clients, deals, projects, invoices..."
                className="w-full pl-9 pr-14 py-2 text-xs bg-slate-100/80 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all text-slate-800 placeholder:text-slate-400"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setResults(EMPTY_RESULTS);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded pointer-events-none">
                  <Command className="w-2.5 h-2.5" />
                  <span>K</span>
                </div>
              )}
            </div>

            {isSearchOpen && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 max-h-96 overflow-y-auto animate-dropdown origin-top">
                {isSearching && (
                  <div className="p-4 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                    <span>Searching...</span>
                  </div>
                )}

                {!searchQuery.trim() && (
                  <div className="p-2 space-y-1">
                    <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Quick Jump
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <Link
                        href="/deals"
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-medium text-slate-700"
                      >
                        <KanbanSquare className="w-3.5 h-3.5 text-blue-600" />
                        <span>Deals</span>
                      </Link>
                      <Link
                        href="/accounts"
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-medium text-slate-700"
                      >
                        <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Clients</span>
                      </Link>
                      <Link
                        href="/projects"
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-medium text-slate-700"
                      >
                        <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Projects</span>
                      </Link>
                      <Link
                        href="/invoices"
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-medium text-slate-700"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-amber-600" />
                        <span>Invoices</span>
                      </Link>
                      {FEATURES.tickets && (
                        <Link
                          href="/tickets"
                          onClick={() => setIsSearchOpen(false)}
                          className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-medium text-slate-700"
                        >
                          <LifeBuoy className="w-3.5 h-3.5 text-rose-600" />
                          <span>Tickets</span>
                        </Link>
                      )}
                      <Link
                        href="/team"
                        onClick={() => setIsSearchOpen(false)}
                        className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 text-xs font-medium text-slate-700"
                      >
                        <Users className="w-3.5 h-3.5 text-violet-600" />
                        <span>Team</span>
                      </Link>
                    </div>
                  </div>
                )}

                {searchQuery.trim().length >= 2 && !isSearching && (
                  <div>
                    {totalResultsCount === 0 ? (
                      <div className="p-6 text-center text-slate-400 text-xs">
                        No records found matching &ldquo;{searchQuery}&rdquo;
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 text-xs">
                        {results.accounts.length > 0 && (
                          <div className="p-2">
                            <div className="px-2 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                              <span>Clients</span>
                              <span>{results.accounts.length}</span>
                            </div>
                            {results.accounts.map((acc) => (
                              <Link
                                key={acc.id}
                                href="/accounts"
                                onClick={() => setIsSearchOpen(false)}
                                className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800"
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                  <span className="font-semibold truncate">{acc.name}</span>
                                </div>
                                <span className="text-[10px] text-slate-400">{acc.city || 'Client'}</span>
                              </Link>
                            ))}
                          </div>
                        )}

                        {results.deals.length > 0 && (
                          <div className="p-2">
                            <div className="px-2 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                              <span>Deals</span>
                              <span>{results.deals.length}</span>
                            </div>
                            {results.deals.map((deal) => (
                              <Link
                                key={deal.id}
                                href="/deals"
                                onClick={() => setIsSearchOpen(false)}
                                className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800"
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <KanbanSquare className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                  <span className="font-semibold truncate">{deal.title}</span>
                                </div>
                                <span className="text-[10px] font-semibold text-emerald-600">
                                  ${(deal.value || 0).toLocaleString()}
                                </span>
                              </Link>
                            ))}
                          </div>
                        )}

                        {results.projects.length > 0 && (
                          <div className="p-2">
                            <div className="px-2 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                              <span>Projects</span>
                              <span>{results.projects.length}</span>
                            </div>
                            {results.projects.map((proj) => (
                              <Link
                                key={proj.id}
                                href="/projects"
                                onClick={() => setIsSearchOpen(false)}
                                className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800"
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <Briefcase className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                  <span className="font-semibold truncate">{proj.name}</span>
                                </div>
                                <span className="text-[10px] text-slate-500 uppercase">{proj.status}</span>
                              </Link>
                            ))}
                          </div>
                        )}

                        {results.invoices.length > 0 && (
                          <div className="p-2">
                            <div className="px-2 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                              <span>Invoices</span>
                              <span>{results.invoices.length}</span>
                            </div>
                            {results.invoices.map((inv) => (
                              <Link
                                key={inv.id}
                                href="/invoices"
                                onClick={() => setIsSearchOpen(false)}
                                className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800"
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <CreditCard className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                  <span className="font-mono font-semibold text-slate-900">{inv.invoiceNumber}</span>
                                </div>
                                <span className="text-[10px] font-semibold text-slate-700">
                                  ${(inv.totalAmount || 0).toLocaleString()}
                                </span>
                              </Link>
                            ))}
                          </div>
                        )}

                        {FEATURES.tickets && results.tickets.length > 0 && (
                          <div className="p-2">
                            <div className="px-2 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                              <span>Tickets</span>
                              <span>{results.tickets.length}</span>
                            </div>
                            {results.tickets.map((t) => (
                              <Link
                                key={t.id}
                                href="/tickets"
                                onClick={() => setIsSearchOpen(false)}
                                className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800"
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <LifeBuoy className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                  <span className="font-semibold truncate">{t.subject}</span>
                                </div>
                                <span className="text-[10px] font-semibold text-rose-600 uppercase">{t.priority}</span>
                              </Link>
                            ))}
                          </div>
                        )}

                        {results.team.length > 0 && (
                          <div className="p-2">
                            <div className="px-2 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                              <span>Team</span>
                              <span>{results.team.length}</span>
                            </div>
                            {results.team.map((user) => (
                              <Link
                                key={user.id}
                                href="/team"
                                onClick={() => setIsSearchOpen(false)}
                                className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-800"
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <Users className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                                  <span className="font-semibold">{user.name}</span>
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

        {/* Right: Quick Create, Theme Color, Notifications & Single User Profile Menu */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Quick Create + Button */}
          <div className="relative" ref={quickCreateRef}>
            <button
              type="button"
              onClick={() => {
                setShowQuickCreate((prev) => !prev);
                setShowNotifications(false);
                setUserMenuOpen(false);
              }}
              aria-label="Quick create"
              title="Quick jump to create"
              className="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>

            {showQuickCreate && (
              <div className="absolute right-0 mt-2 w-52 max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-xl border border-slate-200 p-1.5 z-50 animate-dropdown origin-top-right">
                <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Quick Actions
                </div>
                <Link
                  href="/leads"
                  onClick={() => setShowQuickCreate(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Users2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>Add New Lead</span>
                </Link>
                <Link
                  href="/deals"
                  onClick={() => setShowQuickCreate(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <KanbanSquare className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Create Deal</span>
                </Link>
                <Link
                  href="/accounts"
                  onClick={() => setShowQuickCreate(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Add Client</span>
                </Link>
                <Link
                  href="/invoices"
                  onClick={() => setShowQuickCreate(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <CreditCard className="w-3.5 h-3.5 text-amber-600" />
                  <span>Issue Invoice</span>
                </Link>
              </div>
            )}
          </div>

          <ThemeColorPicker variant="light" />

          {/* Notifications Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setHasUnread(false);
                setUserMenuOpen(false);
              }}
              aria-label="View notifications"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 relative transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {hasUnread && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-xl border border-slate-200 py-3 z-50 animate-dropdown origin-top-right">
                <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">Notifications</span>
                    <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                      3
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    aria-label="Close notifications"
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
                          <div className="text-xs font-semibold text-slate-800 truncate">{notif.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{notif.description}</div>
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
                    className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                  >
                    <span>View Audit Log</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Single User Profile Dropdown */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => {
                setUserMenuOpen(!userMenuOpen);
                setShowNotifications(false);
              }}
              aria-expanded={userMenuOpen}
              aria-label="Open user menu"
              className="flex items-center gap-2.5 p-1.5 pr-2.5 rounded-xl hover:bg-slate-100 border border-slate-200/70 transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <div className="text-xs font-semibold text-slate-900 max-w-[130px] truncate">
                  {currentUserName}
                </div>
                <div className="text-[10px] text-slate-500 max-w-[130px] truncate" title={displayTitle}>
                  {displayTitle}
                </div>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                  userMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-dropdown origin-top-right">
                {/* Account Info */}
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <div className="text-xs font-bold text-slate-900 truncate">{currentUserName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{currentUserEmail}</div>
                  <span className="inline-block mt-1.5 text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                    {roleLabel}
                  </span>
                </div>

                {/* Demo Role Switcher */}
                {FEATURES.demoRoleSwitcher && (
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <label
                      htmlFor="header-role-switcher"
                      className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Switch Role (Demo)</span>
                    </label>
                    <select
                      id="header-role-switcher"
                      aria-label="Active Team Role Switcher"
                      value={selectedEmail}
                      onChange={(e) => handleRoleSwitch(e.target.value)}
                      className="w-full text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
                    >
                      <option value="alex.vance@company.com">Alex Vance (Super Admin)</option>
                      <option value="sarah.j@company.com">Sarah Jenkins (Sales Manager)</option>
                      <option value="michael.c@company.com">Dr. Michael Chen (Delivery Lead)</option>
                      <option value="amanda.c@company.com">Amanda Cooper (Support Agent)</option>
                      <option value="robert.t@company.com">Robert Thorne (Finance Manager)</option>
                    </select>
                  </div>
                )}

                {/* Menu Actions */}
                <div className="p-1.5 space-y-0.5">
                  <Link
                    href="/portal"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <ExternalLink className="w-4 h-4 text-emerald-600" />
                      Client Portal
                    </span>
                    <span className="text-[10px] text-slate-400">Preview</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setChangePasswordOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-blue-600" />
                    <span>Change Password</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Log out of session"
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </div>
              </div>
            )}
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
