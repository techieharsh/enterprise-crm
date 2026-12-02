import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { formatCurrency, formatDate } from '@/lib/utils';
import { FEATURES } from '@/lib/features';
import {
  Briefcase,
  CreditCard,
  LifeBuoy,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Download,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

export const revalidate = 0;

export default async function ClientPortalDashboard({
  searchParams,
}: {
  searchParams?: { orgId?: string };
}) {
  const session = await getCurrentSession();
  const isClientUser = session.role === 'CLIENT_USER';

  // SECURITY: If user is an actual client user, enforce their own organizationId strictly!
  // Prevent any URL query parameter tampering.
  const orgId = isClientUser
    ? (session.organizationId || undefined)
    : (searchParams?.orgId || session.organizationId || undefined);

  const clientOrg = (orgId
    ? await prisma.organization.findUnique({
        where: { id: orgId },
        include: {
          projects: {
            include: {
              milestones: true,
              tasks: true,
            },
          },
          invoices: {
            include: {
              items: true,
              payments: true,
            },
            orderBy: { createdAt: 'desc' },
          },
          tickets: {
            include: { messages: true },
            orderBy: { createdAt: 'desc' },
          },
          contracts: true,
        },
      })
    : null) || (await prisma.organization.findFirst({
    include: {
      projects: {
        include: {
          milestones: true,
          tasks: true,
        },
      },
      invoices: {
        include: {
          items: true,
          payments: true,
        },
        orderBy: { createdAt: 'desc' },
      },
      tickets: {
        include: { messages: true },
        orderBy: { createdAt: 'desc' },
      },
      contracts: true,
    },
  }));

  if (!clientOrg) {
    return <div>No client account found.</div>;
  }

  const unpaidInvoices = clientOrg.invoices.filter((i) => i.status !== 'PAID');
  const outstandingBalance = unpaidInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);

  return (
    <div className="space-y-8">
      {/* Welcome Card */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
              Enterprise Client Workspace
            </span>
            <h1 className="text-2xl font-bold tracking-tight mt-2">
              Welcome, {clientOrg.name}
            </h1>
            <p className="text-slate-300 text-xs mt-1">
              {FEATURES.tickets
                ? 'Real-time access to your active deliverables, billing statements, and technical helpdesk.'
                : 'Real-time access to your active deliverables and billing statements.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={isClientUser ? '/portal/invoices' : `/portal/invoices?orgId=${clientOrg.id}`}
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <CreditCard className="w-4 h-4" />
              Pay Invoices
            </Link>
            {FEATURES.tickets && (
              <Link
                href={isClientUser ? '/portal/tickets' : `/portal/tickets?orgId=${clientOrg.id}`}
                className="bg-white/10 hover:bg-white/20 text-white font-semibold text-xs px-4 py-2.5 rounded-xl border border-white/10 transition-all flex items-center gap-2"
              >
                <LifeBuoy className="w-4 h-4" />
                New Support Request
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Metric Tiles */}
      <div className={`grid grid-cols-1 ${FEATURES.tickets ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-4`}>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Active Deliverables</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {clientOrg.projects.length} Active Projects
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold mt-1">Milestones On Schedule</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-medium">Outstanding Balance</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatCurrency(outstandingBalance)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {unpaidInvoices.length} Pending Invoices
          </div>
        </div>

        {FEATURES.tickets && (
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs text-slate-500 font-medium">Open Support Inquiries</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {clientOrg.tickets.filter((t) => t.status !== 'RESOLVED').length} Tickets
            </div>
            <div className="text-[11px] text-blue-600 font-semibold mt-1">24/7 Dedicated SLA Active</div>
          </div>
        )}
      </div>

      {/* Client Projects Section */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Your Active Project Deliveries</h2>
            <p className="text-xs text-slate-500">Live development milestones and engineering progress</p>
          </div>
        </div>

        <div className="space-y-4">
          {clientOrg.projects.length === 0 ? (
            <div className="p-8 text-center text-slate-400 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
              <Briefcase className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-slate-700 text-xs">No Active Delivery Projects</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Projects and milestone deliverables will appear here once initiated.</p>
            </div>
          ) : (
            clientOrg.projects.map((p) => (
              <div key={p.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-[10px] font-bold bg-purple-100 text-purple-700 px-2 py-0.5 rounded">
                    {p.code}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 mt-1">{p.name}</h3>
                </div>
                <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full">
                  {p.status.replace('_', ' ')}
                </span>
              </div>

              {/* Milestones checklist */}
              <div className="space-y-2 pt-2">
                <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Deliverable Milestones:
                </div>
                {p.milestones.map((m) => (
                  <div key={m.id} className="flex items-center justify-between text-xs bg-white p-2.5 rounded-lg border border-slate-200/80">
                    <span className="font-medium text-slate-800 flex items-center gap-2">
                      <CheckCircle2 className={`w-4 h-4 ${m.status === 'COMPLETED' ? 'text-emerald-500' : 'text-slate-300'}`} />
                      {m.title}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${m.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {m.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )))}
        </div>
      </div>

      {/* Invoices & Billing Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Billing Statements & Invoices</h2>
            <p className="text-xs text-slate-500">View and settle retainers and service invoices</p>
          </div>
          <Link href={isClientUser ? '/portal/invoices' : `/portal/invoices?orgId=${clientOrg.id}`} className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
            View All Statements <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {clientOrg.invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{inv.invoiceNumber}</td>
                  <td className="py-3 px-4 text-slate-600">{inv.items[0]?.description || 'Monthly Retainer'}</td>
                  <td className="py-3 px-4 text-slate-500">{formatDate(inv.dueDate)}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{formatCurrency(inv.totalAmount)}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {inv.status !== 'PAID' ? (
                      <Link
                        href={isClientUser ? `/portal/invoices?payInvoiceId=${inv.id}` : `/portal/invoices?orgId=${clientOrg.id}&payInvoiceId=${inv.id}`}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] px-3 py-1 rounded-lg transition-all inline-block"
                      >
                        Pay via Stripe
                      </Link>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-medium">Receipt Available</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
