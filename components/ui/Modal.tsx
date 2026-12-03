'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

// Track active open modals so body scroll lock is only released when the last modal closes
let activeModalCount = 0;
let previousBodyOverflow: string | null = null;

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Tailwind classes applied to the centered modal panel (e.g. "max-w-lg p-6 space-y-4") */
  panelClassName?: string;
  /** Optional extra classes on the full-viewport backdrop overlay */
  overlayClassName?: string;
  /** Dismiss modal when clicking the dimmed backdrop outside the panel (default: true) */
  closeOnBackdrop?: boolean;
  /** Dismiss modal when pressing the Escape key (default: true) */
  closeOnEscape?: boolean;
  ariaLabel?: string;
  ariaLabelledBy?: string;
}

/**
 * Viewport-anchored, portal-rendered modal dialog.
 * Renders directly into `document.body` so ancestor transforms/animations/overflow
 * never trap `position: fixed`, ensuring full-screen backdrop coverage and
 * responsive centering/scrolling across all screen sizes and page heights.
 */
export function Modal({
  isOpen,
  onClose,
  children,
  panelClassName,
  overlayClassName,
  closeOnBackdrop = true,
  closeOnEscape = true,
  ariaLabel,
  ariaLabelledBy,
}: ModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen || !mounted) return;

    if (activeModalCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    activeModalCount += 1;

    return () => {
      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0) {
        document.body.style.overflow = previousBodyOverflow ?? '';
        previousBodyOverflow = null;
      }
    };
  }, [isOpen, mounted]);

  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeOnEscape, onClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      onClick={() => {
        if (closeOnBackdrop) onClose();
      }}
      className={cn(
        'fixed inset-0 z-[100] overflow-y-auto bg-slate-900/60 backdrop-blur-sm animate-modal-backdrop print:static print:overflow-visible print:bg-white print:p-0',
        overlayClassName
      )}
    >
      <div className="flex min-h-full items-center justify-center p-3 sm:p-6 print:block print:min-h-0 print:p-0">
        <div
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'relative w-full bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 animate-modal-content my-auto',
            panelClassName
          )}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
