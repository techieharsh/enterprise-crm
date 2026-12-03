import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { getOptionalSession } from '@/lib/auth';
import { ROLE_CONFIGS, UserRole } from '@/lib/permissions';

const PERMISSIONS_FILE = path.join(process.cwd(), 'prisma', 'permissions.json');

function loadPermissions(): Record<string, string[]> {
  try {
    if (fs.existsSync(PERMISSIONS_FILE)) {
      const data = fs.readFileSync(PERMISSIONS_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Error reading permissions file:', e);
  }

  // Fallback from code configs
  const fallback: Record<string, string[]> = {};
  for (const [key, cfg] of Object.entries(ROLE_CONFIGS)) {
    fallback[key] = cfg.allowedRoutes;
  }
  return fallback;
}

function savePermissions(perms: Record<string, string[]>): void {
  fs.writeFileSync(PERMISSIONS_FILE, JSON.stringify(perms, null, 2), 'utf-8');
}

export async function GET() {
  const session = await getOptionalSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const perms = loadPermissions();
  return NextResponse.json({ permissions: perms });
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized: Only Super Administrators can customize role permissions.' },
        { status: 403 }
      );
    }

    const { role, route, enabled } = await req.json();

    if (!role || !route || typeof enabled !== 'boolean') {
      return NextResponse.json({ error: 'Missing role, route, or enabled flag' }, { status: 400 });
    }

    const perms = loadPermissions();
    if (!perms[role]) {
      perms[role] = [];
    }

    if (enabled) {
      if (!perms[role].includes(route)) {
        perms[role].push(route);
      }
    } else {
      perms[role] = perms[role].filter((r) => r !== route);
    }

    savePermissions(perms);

    // Record in Audit Trail
    await prisma.auditLog.create({
      data: {
        userId: session.id,
        entityType: 'ROLE_PERMISSION',
        entityId: `${role}:${route}`,
        action: enabled ? 'GRANT_PERMISSION' : 'REVOKE_PERMISSION',
        details: `${enabled ? 'Granted' : 'Revoked'} access to module route "${route}" for role "${role}"`,
      },
    });

    return NextResponse.json({
      success: true,
      role,
      route,
      enabled,
      permissions: perms,
    });
  } catch (error) {
    console.error('Error updating permissions:', error);
    return NextResponse.json({ error: 'Failed to update module permissions' }, { status: 500 });
  }
}
