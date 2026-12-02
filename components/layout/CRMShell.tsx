'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { UserRole } from '@/lib/permissions';

interface CRMShellProps {
  currentRole: UserRole;
  currentUserName: string;
  currentUserEmail: string;
  currentUserTitle?: string;
  allowedRoutes: string[];
  children: React.ReactNode;
}

const SIDEBAR_STORAGE_KEY = 'crm_sidebar_collapsed';

export function CRMShell({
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
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        currentRole={currentRole}
        currentUserName={currentUserName}
        currentUserEmail={currentUserEmail}
        currentUserTitle={currentUserTitle}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />
      <div className="flex flex-1 min-w-0">
        <Sidebar
          currentRole={currentRole}
          allowedRoutes={allowedRoutes}
          isCollapsed={isCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
