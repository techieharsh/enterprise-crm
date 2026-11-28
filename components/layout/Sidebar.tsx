'use client';

import React from 'react';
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
  Shield,
  History,
  PhoneCall,
  UserCheck,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { UserRole, ROLE_CONFIGS, isRouteAllowed } from '@/lib/permissions';

interface NavSection {
  title: string;
  items: {
    name: string;
    href: string;
    icon: React.ElementType;
    badge?: string;
  }[];
}

const allNavSections: NavSection[] = [
  {
    title: 'Core & Analytics',
    items: [
      { name: 'Executive BI Dashboard', href: '/', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Sales & Client CRM',
    items: [
      { name: 'Deals & Pipeline', href: '/deals', icon: KanbanSquare, badge: 'Kanban' },
      { name: 'Client Accounts', href: '/accounts', icon: Building2, badge: '105' },
      { name: 'Lead Ingestion', href: '/leads', icon: Users2 },
      { name: 'Omnichannel Calls', href: '/activities', icon: PhoneCall },
    ],
  },
  {
    title: 'Delivery & Services',
    items: [
      { name: 'Client Projects', href: '/projects', icon: Briefcase, badge: 'Active' },
      { name: 'Time & Billable Hours', href: '/timesheets', icon: Clock },
    ],
  },
  {
    title: 'Support & Contracts',
    items: [
      { name: 'Helpdesk & SLA Tickets', href: '/tickets', icon: LifeBuoy, badge: 'SLA' },
      { name: 'Contracts & E-Sign', href: '/contracts', icon: FileText },
    ],
  },
  {
    title: 'Finance & Invoicing',
    items: [
      { name: 'Invoices & Retainers', href: '/invoices', icon: CreditCard, badge: 'Billing' },
    ],
  },
  {
    title: 'Automation & Growth',
    items: [
      { name: 'Marketing Drip Sequences', href: '/campaigns', icon: MailCheck },
      { name: 'Workflow Event Rules', href: '/workflows', icon: Zap },
    ],
  },
  {
    title: 'Governance & RBAC',
    items: [
      { name: '50 Team Members & RBAC', href: '/team', icon: UserCheck, badge: '50' },
      { name: 'Audit Trail & Compliance', href: '/audit', icon: History },
    ],
  },
];

interface SidebarProps {
  currentRole?: UserRole;
  allowedRoutes?: string[];
}

export function Sidebar({ currentRole = 'SUPER_ADMIN', allowedRoutes }: SidebarProps) {
  const pathname = usePathname();
  const roleConfig = ROLE_CONFIGS[currentRole] || ROLE_CONFIGS.SUPER_ADMIN;

  // Dynamic route checking
  const checkAllowed = (href: string) => {
    if (allowedRoutes && allowedRoutes.length > 0) {
      if (allowedRoutes.includes(href)) return true;
      return allowedRoutes.some((allowed) => allowed !== '/' && href.startsWith(allowed));
    }
    return isRouteAllowed(currentRole, href);
  };

  const filteredSections = allNavSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => checkAllowed(item.href)),
    }))
    .filter((section) => section.items.length > 0);

  const totalAuthorized = filteredSections.reduce((acc, s) => acc + s.items.length, 0);

  return (
    <aside className="w-64 border-r border-slate-200/80 bg-white/95 backdrop-blur-md h-[calc(100vh-4rem)] sticky top-16 flex flex-col justify-between overflow-y-auto p-4 transition-all duration-300">
      <div className="space-y-6">
        {/* Role Pill Card */}
        <div className="p-3 bg-gradient-to-br from-slate-900 to-indigo-950 rounded-2xl text-white shadow-premium relative overflow-hidden group">
          <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-blue-500/10 rounded-full blur-xl group-hover:bg-blue-500/20 transition-all duration-500" />
          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-300 uppercase tracking-wider mb-1">
            <span>Security Context</span>
            <span className="flex items-center gap-1 text-emerald-400 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Live
            </span>
          </div>
          <div className="text-xs font-bold text-white truncate">
            {roleConfig.label.split('/')[0]}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/10 text-[10px] text-indigo-200">
            <span>Modules Authorized</span>
            <span className="font-bold text-white bg-white/15 px-1.5 py-0.5 rounded font-mono">
              {totalAuthorized} / 12
            </span>
          </div>
        </div>

        {/* Navigation Sections */}
        {filteredSections.map((section, idx) => (
          <div key={idx} className="space-y-1">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-1.5">
              {section.title}
            </h3>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex items-center justify-between px-3 py-2 text-xs font-medium rounded-xl transition-all duration-200 group relative',
                        isActive
                          ? 'bg-gradient-to-r from-blue-50 to-indigo-50/50 text-blue-700 font-bold shadow-2xs border border-blue-200/50'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:translate-x-0.5'
                      )}
                    >
                      {/* Active Indicator Bar */}
                      {isActive && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-blue-600 rounded-r-full shadow-glow-blue" />
                      )}

                      <div className="flex items-center gap-2.5">
                        <Icon
                          className={cn(
                            'w-4 h-4 transition-transform duration-200 group-hover:scale-110',
                            isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
                          )}
                        />
                        <span className="truncate">{item.name}</span>
                      </div>

                      {item.badge && (
                        <span
                          className={cn(
                            'text-[10px] font-bold px-1.5 py-0.5 rounded-full transition-colors',
                            isActive
                              ? 'bg-blue-600 text-white shadow-2xs'
                              : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200'
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {/* Footer System Badge */}
      <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 px-2">
        <div className="flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-indigo-500" />
          <span className="font-medium">RBAC Enforced</span>
        </div>
        <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-bold">
          SOC2 Type II
        </span>
      </div>
    </aside>
  );
}
