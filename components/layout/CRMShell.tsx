'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { SessionGuard } from '@/components/auth/SessionGuard';
import { UserRole } from '@/lib/permissions';

interface CRMShellProps {
  currentUserId: string;
  currentRole: UserRole;
  currentUserName: string;
  currentUserEmail: string;
  currentUserTitle?: string;
  allowedRoutes: string[];
  children: React.ReactNode;
}

const SIDEBAR_STORAGE_KEY = 'crm_sidebar_collapsed';

export function CRMShell({
  currentUserId,
  currentRole,
  currentUserName,
  currentUserEmail,
  currentUserTitle,
  allowedRoutes,
  children,
}: CRMShellProps) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Restore sidebar collapsed preference on client mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === 'true') {
        setIsCollapsed(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Close mobile drawer whenever navigation occurs
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      <SessionGuard userId={currentUserId} userRole={currentRole} />
      <Sidebar
        currentRole={currentRole}
        allowedRoutes={allowedRoutes}
        isCollapsed={isCollapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="flex flex-1 flex-col min-w-0">
        <Navbar
          currentRole={currentRole}
          currentUserName={currentUserName}
          currentUserEmail={currentUserEmail}
          currentUserTitle={currentUserTitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7 overflow-y-auto max-w-[1440px] mx-auto w-full">
          <div key={pathname} className="animate-page-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
