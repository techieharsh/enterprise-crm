import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { FEATURES } from '@/lib/features';
import { getOptionalSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const session = await getOptionalSession();
    if (!session || session.role === 'CLIENT_USER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q')?.trim() || '';

    if (!query || query.length < 2) {
      return NextResponse.json({
        accounts: [],
        deals: [],
        projects: [],
        invoices: [],
        tickets: [],
        team: [],
      });
    }

    const [accounts, deals, projects, invoices, tickets, team] = await Promise.all([
      prisma.organization.findMany({
        where: {
          OR: [
            { name: { contains: query } },
            { industry: { contains: query } },
            { city: { contains: query } },
          ],
        },
        select: { id: true, name: true, tier: true, industry: true, city: true },
        take: 4,
      }),
      prisma.deal.findMany({
        where: {
          title: { contains: query },
        },
        select: {
          id: true,
          title: true,
          value: true,
          stage: { select: { name: true } },
          organization: { select: { name: true } },
        },
        take: 4,
      }),
      prisma.project.findMany({
        where: {
          OR: [
            { name: { contains: query } },
            { code: { contains: query } },
          ],
        },
        select: {
          id: true,
          name: true,
          code: true,
          status: true,
          organization: { select: { name: true } },
        },
        take: 4,
      }),
      prisma.invoice.findMany({
        where: {
          OR: [
            { invoiceNumber: { contains: query } },
            { organization: { name: { contains: query } } },
          ],
        },
        select: {
          id: true,
          invoiceNumber: true,
          totalAmount: true,
          status: true,
          organization: { select: { name: true } },
        },
        take: 4,
      }),
      FEATURES.tickets
        ? prisma.ticket.findMany({
            where: {
              OR: [
                { ticketNumber: { contains: query } },
                { subject: { contains: query } },
              ],
            },
            select: {
              id: true,
              ticketNumber: true,
              subject: true,
              priority: true,
              status: true,
              organization: { select: { name: true } },
            },
            take: 4,
          })
        : Promise.resolve([]),
      prisma.user.findMany({
        where: {
          OR: [
            { name: { contains: query } },
            { email: { contains: query } },
            { department: { contains: query } },
          ],
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          title: true,
        },
        take: 4,
      }),
    ]);

    return NextResponse.json({
      accounts,
      deals,
      projects,
      invoices,
      tickets,
      team,
    });
  } catch (error) {
    console.error('Search API error:', error);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
