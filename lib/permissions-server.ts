import fs from 'fs';
import path from 'path';
import { ROLE_CONFIGS, UserRole } from './permissions';

const PERMISSIONS_FILE = path.join(process.cwd(), 'prisma', 'permissions.json');

export function getDynamicPermissionsMap(): Record<string, string[]> {
  try {
    if (fs.existsSync(PERMISSIONS_FILE)) {
      const data = fs.readFileSync(PERMISSIONS_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (e) {
    // fallback
  }

  const fallback: Record<string, string[]> = {};
  for (const [key, cfg] of Object.entries(ROLE_CONFIGS)) {
    fallback[key] = cfg.allowedRoutes;
  }
  return fallback;
}

export function isRouteAllowedDynamic(role: UserRole, routePath: string): boolean {
  const map = getDynamicPermissionsMap();
  const routes = map[role] || ROLE_CONFIGS[role]?.allowedRoutes || [];
  if (routes.includes(routePath)) return true;
  return routes.some((allowed) => allowed !== '/' && routePath.startsWith(allowed));
}
