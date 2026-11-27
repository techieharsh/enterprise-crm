export type UserRole =
  | 'SUPER_ADMIN'
  | 'SALES_MANAGER'
  | 'SALES_REP'
  | 'PROJECT_MANAGER'
  | 'SUPPORT_AGENT'
  | 'FINANCE_ADMIN'
  | 'CLIENT_USER';

export interface AuthSession {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string | null;
  title: string | null;
  organizationId?: string | null;
  organizationName?: string | null;
}

export interface RoleConfig {
  label: string;
  description: string;
  allowedRoutes: string[];
  capabilities: {
    canViewDeals: boolean;
    canEditDeals: boolean;
    canViewFinancials: boolean;
    canEditFinancials: boolean;
    canManageProjects: boolean;
    canLogTime: boolean;
    canResolveTickets: boolean;
    canManageWorkflows: boolean;
    canManageTeam: boolean;
    canViewAuditLogs: boolean;
  };
}

export const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  SUPER_ADMIN: {
    label: 'Super Administrator / C-Suite',
    description: 'Full uninhibited access across all 12 modules, financial metrics, team governance, and security audit logs.',
    allowedRoutes: [
      '/',
      '/deals',
      '/accounts',
      '/leads',
      '/activities',
      '/projects',
      '/timesheets',
      '/tickets',
      '/contracts',
      '/invoices',
      '/campaigns',
      '/workflows',
      '/team',
      '/audit',
    ],
    capabilities: {
      canViewDeals: true,
      canEditDeals: true,
      canViewFinancials: true,
      canEditFinancials: true,
      canManageProjects: true,
      canLogTime: true,
      canResolveTickets: true,
      canManageWorkflows: true,
      canManageTeam: true,
      canViewAuditLogs: true,
    },
  },
  SALES_MANAGER: {
    label: 'Sales VP & Manager',
    description: 'Manages sales pipelines, lead routing, commercial contracts, customer accounts, and sales team members.',
    allowedRoutes: [
      '/',
      '/deals',
      '/accounts',
      '/leads',
      '/activities',
      '/contracts',
      '/campaigns',
      '/team',
    ],
    capabilities: {
      canViewDeals: true,
      canEditDeals: true,
      canViewFinancials: false,
      canEditFinancials: false,
      canManageProjects: false,
      canLogTime: false,
      canResolveTickets: false,
      canManageWorkflows: false,
      canManageTeam: true,
      canViewAuditLogs: false,
    },
  },
  SALES_REP: {
    label: 'Account Executive / Sales Rep',
    description: 'Focused on assigned leads, personal opportunities, contact communication logs, and customer contracts.',
    allowedRoutes: [
      '/',
      '/deals',
      '/accounts',
      '/leads',
      '/activities',
      '/contracts',
    ],
    capabilities: {
      canViewDeals: true,
      canEditDeals: true,
      canViewFinancials: false,
      canEditFinancials: false,
      canManageProjects: false,
      canLogTime: false,
      canResolveTickets: false,
      canManageWorkflows: false,
      canManageTeam: false,
      canViewAuditLogs: false,
    },
  },
  PROJECT_MANAGER: {
    label: 'Delivery Lead / Technical PM',
    description: 'Oversees client project delivery, engineering tasks, milestone sign-offs, team timesheets, and technical helpdesk.',
    allowedRoutes: [
      '/',
      '/projects',
      '/timesheets',
      '/accounts',
      '/activities',
      '/tickets',
    ],
    capabilities: {
      canViewDeals: false,
      canEditDeals: false,
      canViewFinancials: false,
      canEditFinancials: false,
      canManageProjects: true,
      canLogTime: true,
      canResolveTickets: true,
      canManageWorkflows: false,
      canManageTeam: false,
      canViewAuditLogs: false,
    },
  },
  SUPPORT_AGENT: {
    label: 'Customer Success / Support Agent',
    description: 'Handles 24/7 client helpdesk tickets, SLA escalations, client communication history, and CSAT scores.',
    allowedRoutes: [
      '/',
      '/tickets',
      '/accounts',
      '/activities',
    ],
    capabilities: {
      canViewDeals: false,
      canEditDeals: false,
      canViewFinancials: false,
      canEditFinancials: false,
      canManageProjects: false,
      canLogTime: false,
      canResolveTickets: true,
      canManageWorkflows: false,
      canManageTeam: false,
      canViewAuditLogs: false,
    },
  },
  FINANCE_ADMIN: {
    label: 'Finance & Invoicing Manager',
    description: 'Controls invoices, retainer billing, stripe payment reconciliation, client financial history, and contracts.',
    allowedRoutes: [
      '/',
      '/invoices',
      '/accounts',
      '/contracts',
      '/deals',
    ],
    capabilities: {
      canViewDeals: true,
      canEditDeals: false,
      canViewFinancials: true,
      canEditFinancials: true,
      canManageProjects: false,
      canLogTime: false,
      canResolveTickets: false,
      canManageWorkflows: false,
      canManageTeam: false,
      canViewAuditLogs: false,
    },
  },
  CLIENT_USER: {
    label: 'External Client Partner',
    description: 'Restricted purely to the dedicated client self-service portal (/portal).',
    allowedRoutes: [
      '/portal',
      '/portal/invoices',
      '/portal/tickets',
    ],
    capabilities: {
      canViewDeals: false,
      canEditDeals: false,
      canViewFinancials: false,
      canEditFinancials: false,
      canManageProjects: false,
      canLogTime: false,
      canResolveTickets: false,
      canManageWorkflows: false,
      canManageTeam: false,
      canViewAuditLogs: false,
    },
  },
};

export function isRouteAllowed(role: UserRole, routePath: string): boolean {
  const config = ROLE_CONFIGS[role];
  if (!config) return false;

  // Root or exact match
  if (config.allowedRoutes.includes(routePath)) return true;

  // Prefix matching for nested paths (e.g., /portal/invoices -> /portal)
  return config.allowedRoutes.some(
    (allowed) => allowed !== '/' && routePath.startsWith(allowed)
  );
}
