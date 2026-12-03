/**
 * Central module visibility flags.
 * Set any flag to `true` to re-enable the module across navigation,
 * dashboards, search, portal, and route guards.
 */
export const FEATURES = {
  timesheets: false,
  tickets: false,
  campaigns: false,
  workflows: false,
  demoQuickLogin: false,
  demoRoleSwitcher: false,
} as const;

export type FeatureKey = keyof typeof FEATURES;

/**
 * Returns whether a given route path is currently enabled.
 */
export function isFeatureRouteEnabled(routePath: string): boolean {
  if (routePath === '/timesheets' || routePath.startsWith('/timesheets/')) {
    return FEATURES.timesheets;
  }
  if (
    routePath === '/tickets' ||
    routePath.startsWith('/tickets/') ||
    routePath === '/portal/tickets' ||
    routePath.startsWith('/portal/tickets/')
  ) {
    return FEATURES.tickets;
  }
  if (routePath === '/campaigns' || routePath.startsWith('/campaigns/')) {
    return FEATURES.campaigns;
  }
  if (routePath === '/workflows' || routePath.startsWith('/workflows/')) {
    return FEATURES.workflows;
  }
  return true;
}
