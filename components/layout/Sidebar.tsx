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
  UserCheck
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

  // Use dynamic allowedRoutes passed from server, or fallback to static function
  const checkAllowed = (href: string) => {
    if (allowedRoutes && allowedRoutes.length > 0) {
      if (allowedRoutes.includes(href)) return true;
      return allowedRoutes.some((allowed) => allowed !== '/' && href.startsWith(allowed));
    }
    return isRouteAllowed(currentRole, href);
  };

  // Dynamically filter sections and items based on the user's role permissions
  const filteredSections = allNavSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => checkAllowed(item.href)),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <aside className="w-64 border-r border-slate-200 bg-white h-[calc(100vh-4rem)] sticky top-16 flex flex-col justify-between overflow-y-auto p-4">
      <div className="space-y-6">
        {/* Role Pill Indicator */}
        <div className="px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl">
          <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Active Role Access
          </div>
          <div className="text-xs font-bold text-slate-800 mt-0.5 truncate">
            {roleConfig.label.split('/')[0]}
          </div>
          <div className="text-[10px] text-blue-600 font-semibold mt-0.5">
            {filteredSections.reduce((acc, s) => acc + s.items.length, 0)} Modules Authorized
          </div>
        </div>

        {filteredSections.map((section, idx) => (
          <div key={idx}>
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
              {section.title}
            </h3>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-colors',
                        isActive
                          ? 'bg-blue-50 text-blue-700 font-semibold shadow-xs'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={cn('w-4 h-4', isActive ? 'text-blue-600' : 'text-slate-400')} />
                        <span>{item.name}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={cn(
                            'text-[10px] font-medium px-1.5 py-0.5 rounded-full',
                            isActive
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-slate-100 text-slate-600'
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

      <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400 text-center">
        Role-Based Access Control • Active
      </div>
    </aside>
  );
}
