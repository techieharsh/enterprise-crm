import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentSession, isRouteAllowed } from '@/lib/auth';
import { FEATURES } from '@/lib/features';
import { PermissionDenied } from '@/components/auth/PermissionDenied';
import { CampaignsClient } from '@/components/campaigns/CampaignsClient';

export const revalidate = 0;

export default async function CampaignsPage() {
  if (!FEATURES.campaigns) {
    redirect('/');
  }

  const session = await getCurrentSession();

  if (!isRouteAllowed(session.role, '/campaigns')) {
    return <PermissionDenied role={session.role} moduleName="Marketing Campaigns & Drip Sequences" />;
  }

  const campaigns = await prisma.campaign.findMany({
    include: {
      creator: { select: { id: true, name: true } },
      dripSteps: { orderBy: { stepNumber: 'asc' } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return <CampaignsClient initialCampaigns={campaigns as any} />;
}
