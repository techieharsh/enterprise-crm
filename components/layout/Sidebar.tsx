'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users2,
  Building2,
  KanbanSquare,
  Briefcase,
  Clock,
  LifeBuoy,
  CreditCard,
  FileText,
  MailCheck,
  Zap,
  History,
  PhoneCall,
  UserCheck,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { UserRole, ROLE_CONFIGS, isRouteAllowed } from '@/lib/permissions';
import { isFeatureRouteEnabled, FEATURES } from '@/lib/features';

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
}

interface NavGroup {
  id: string;
  title: string;
  collapsible?: boolean;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    id: 'overview',
    title: 'Overview',
    items: [{ name: 'Dashboard', href: '/', icon: LayoutDashboard }],
  },
  {
    id: 'sales',
    title: 'Sales',
    items: [
      { name: 'Leads', href: '/leads', icon: Users2 },
      { name: 'Deals', href: '/deals', icon: KanbanSquare },
      { name: 'Clients', href: '/accounts', icon: Building2 },
      { name: 'Activities', href: '/activities', icon: PhoneCall },
    ],
  },
  {
    id: 'work',
    title: 'Work & Billing',
    items: [
      { name: 'Projects', href: '/projects', icon: Briefcase },
      { name: 'Timesheets', href: '/timesheets', icon: Clock },
      { name: 'Tickets', href: '/tickets', icon: LifeBuoy },
      { name: 'Contracts', href: '/contracts', icon: FileText },
      { name: 'Invoices', href: '/invoices', icon: CreditCard },
    ],
  },
  {
    id: 'admin',
    title: FEATURES.campaigns || FEATURES.workflows ? 'Admin & Growth' : 'Admin',
    collapsible: true,
    items: [
      { name: 'Campaigns', href: '/campaigns', icon: MailCheck },
      { name: 'Automations', href: '/workflows', icon: Zap },
      { name: 'Team', href: '/team', icon: UserCheck },
      { name: 'Audit Log', href: '/audit', icon: History },
    ],
  },
];

interface SidebarProps {
  currentRole?: UserRole;
  allowedRoutes?: string[];
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({
  currentRole = 'SUPER_ADMIN',
  allowedRoutes,
  isCollapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const roleConfig = ROLE_CONFIGS[currentRole] || ROLE_CONFIGS.SUPER_ADMIN;

  const checkAllowed = (href: string) => {
    if (!isFeatureRouteEnabled(href)) return false;
    if (allowedRoutes && allowedRoutes.length > 0) {
      if (allowedRoutes.includes(href)) return true;
      return allowedRoutes.some((allowed) => allowed !== '/' && href.startsWith(allowed));
    }
    return isRouteAllowed(currentRole, href);
  };

  const filteredGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => checkAllowed(item.href)),
    }))
    .filter((group) => group.items.length > 0);

  const adminGroup = filteredGroups.find((g) => g.id === 'admin');
  const isAdminRouteActive = Boolean(
    adminGroup?.items.some((item) => pathname === item.href)
  );

  // Collapse secondary Admin & Growth section by default unless user is on one of its pages
  const [adminExpanded, setAdminExpanded] = useState(isAdminRouteActive);

  useEffect(() => {
    if (isAdminRouteActive) {
      setAdminExpanded(true);
    }
  }, [isAdminRouteActive]);

  const shortRoleLabel = roleConfig.label.split('/')[0].trim();

  const renderNavContent = (compact: boolean) => (
    <div className="flex flex-col justify-between h-full">
      <div className="space-y-4">
        {filteredGroups.map((group, idx) => {
          const isCollapsible = Boolean(group.collapsible) && !compact;
          const isOpen = !isCollapsible || adminExpanded;

          return (
            <div
              key={group.id}
              className={cn(idx > 0 && compact && 'pt-3 border-t border-slate-100')}
            >
              {!compact && group.id !== 'overview' && (
                isCollapsible ? (
                  <button
                    type="button"
                    onClick={() => setAdminExpanded((prev) => !prev)}
                    aria-expanded={adminExpanded}
                    className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-slate-600 uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={cn(
                        'w-3.5 h-3.5 transition-transform duration-200',
                        adminExpanded ? 'rotate-180' : ''
                      )}
                    />
                  </button>
                ) : (
                  <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-1">
                    {group.title}
                  </h3>
                )
              )}

              {isOpen && (
                <ul className="space-y-0.5 mt-1">
                  {group.items.map((item) => {
                    const isActive = pathname === item.href;
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          title={compact ? item.name : undefined}
                          onClick={onCloseMobile}
                          className={cn(
                            'flex items-center rounded-xl text-sm transition-colors duration-150 group relative',
                            compact ? 'justify-center p-2.5' : 'gap-3 px-3 py-2',
                            isActive
                              ? 'bg-blue-50 text-blue-700 font-semibold'
                              : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 font-medium'
                          )}
                        >
                          {isActive && !compact && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-blue-600 rounded-r-full" />
                          )}
                          <Icon
                            className={cn(
                              'w-4 h-4 shrink-0',
                              isActive
                                ? 'text-blue-600'
                                : 'text-slate-400 group-hover:text-slate-600'
                            )}
                          />
                          {!compact && <span className="truncate">{item.name}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {/* Sidebar Footer: Role context + Desktop Collapse Toggle */}
      <div className="pt-3 mt-4 border-t border-slate-100 space-y-2">
        {!compact && (
          <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/70">
            <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
              Access Role
            </div>
            <div className="text-xs font-semibold text-slate-700 truncate">
              {shortRoleLabel}
            </div>
          </div>
        )}

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'hidden lg:flex items-center w-full rounded-xl text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer',
              compact ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2'
            )}
          >
            {compact ? (
              <PanelLeftOpen className="w-4 h-4 shrink-0" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4 shrink-0" />
                <span>Collapse Menu</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col border-r border-slate-200/80 bg-white h-[calc(100vh-4rem)] sticky top-16 overflow-y-auto transition-all duration-200 shrink-0',
          isCollapsed ? 'w-16 p-2.5' : 'w-60 p-3.5'
        )}
      >
        {renderNavContent(isCollapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full border-r border-slate-200 p-4 flex flex-col shadow-2xl z-10 overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <span className="text-sm font-bold text-slate-900">Navigation</span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1">{renderNavContent(false)}</div>
          </aside>
        </div>
      )}
    </>
  );
}
