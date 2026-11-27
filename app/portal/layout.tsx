import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth';
import { 
  Building2, 
  ArrowLeft, 
  Briefcase, 
  CreditCard, 
  LifeBuoy, 
  LogOut,
  ChevronDown
} from 'lucide-react';

export default async function ClientPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();

  // Fetch sample client organizations for switching client view
  const sampleOrgs = await prisma.organization.findMany({
    take: 8,
    orderBy: { name: 'asc' },
  });

  const activeOrgName = session.organizationName || sampleOrgs[0]?.name || 'Apex Technologies';

  return (
    <div className="min-h-screen flex flex-col bg-slate-100/70">
      {/* Top Client Portal Bar */}
      <header className="h-16 bg-slate-900 border-b border-slate-800 text-white px-6 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Staff Workspace</span>
          </Link>

          <div className="flex items-center gap-3 pl-4 border-l border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm border border-emerald-500/30">
              CP
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
                Client Service Portal
                <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-semibold">
                  Secure Client View
                </span>
              </div>
              <p className="text-[11px] text-slate-400">100+ Enterprise & Mid-Market Client Accounts</p>
            </div>
          </div>
        </div>

        {/* Client Account Selector & Logout */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg text-xs">
            <Building2 className="w-4 h-4 text-emerald-400" />
            <span className="text-slate-400">Viewing as Client:</span>
            <span className="font-semibold text-white">
              {activeOrgName}
            </span>
          </div>

          <div className="flex items-center gap-3 pl-3 border-l border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
                {session.name ? session.name.split(' ').map(n => n[0]).join('') : 'CL'}
              </div>
              <div className="hidden sm:block text-left text-xs leading-tight">
                <div className="font-semibold text-white">{session.name || 'Client Contact'}</div>
                <div className="text-[10px] text-slate-400">Verified Client Access</div>
              </div>
            </div>

            <Link
              href="/api/auth/logout"
              title="Sign out of Client Portal"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs font-semibold"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Subnav for Client Portal */}
      <nav className="bg-white border-b border-slate-200 px-6 py-2.5 flex items-center gap-6 text-xs font-semibold text-slate-600">
        <Link href="/portal" className="text-emerald-700 border-b-2 border-emerald-600 pb-1 flex items-center gap-1.5">
          <Briefcase className="w-4 h-4" />
          Dashboard & Projects
        </Link>
        <Link href="/portal/invoices" className="hover:text-slate-900 pb-1 flex items-center gap-1.5">
          <CreditCard className="w-4 h-4" />
          Invoices & Payments
        </Link>
        <Link href="/portal/tickets" className="hover:text-slate-900 pb-1 flex items-center gap-1.5">
          <LifeBuoy className="w-4 h-4" />
          Support Desk
        </Link>
      </nav>

      <main className="flex-1 p-8 max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
