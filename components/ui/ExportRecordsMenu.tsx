'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  ChevronDown,
  Check,
} from 'lucide-react';
import {
  ExportColumn,
  exportRecordsToCSV,
  exportRecordsToPDF,
} from '@/lib/export';
import { cn } from '@/lib/utils';

interface ExportRecordsMenuProps<T> {
  filename: string;
  title: string;
  subtitle?: string;
  columns: ExportColumn<T>[];
  rows: T[];
  orientation?: 'portrait' | 'landscape';
  label?: string;
  className?: string;
}

export function ExportRecordsMenu<T>({
  filename,
  title,
  subtitle,
  columns,
  rows,
  orientation,
  label = 'Export',
  className,
}: ExportRecordsMenuProps<T>) {
  const [open, setOpen] = useState(false);
  const [exportedType, setExportedType] = useState<'csv' | 'pdf' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleExportCSV = () => {
    exportRecordsToCSV({ filename, columns, rows });
    setExportedType('csv');
    setOpen(false);
    setTimeout(() => setExportedType(null), 2200);
  };

  const handleExportPDF = () => {
    exportRecordsToPDF({
      filename,
      title,
      subtitle,
      columns,
      rows,
      orientation,
    });
    setExportedType('pdf');
    setOpen(false);
    setTimeout(() => setExportedType(null), 2200);
  };

  return (
    <div className={cn('relative inline-block print:hidden', className)} ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={rows.length === 0}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Export ${title} records`}
        className={cn(
          'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 cursor-pointer active:scale-[0.98]',
          exportedType
            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-xs'
            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 shadow-xs',
          rows.length === 0 && 'opacity-50 cursor-not-allowed'
        )}
      >
        {exportedType ? (
          <Check className="w-4 h-4 text-emerald-600" />
        ) : (
          <Download className="w-4 h-4 text-slate-500" />
        )}
        <span>
          {exportedType
            ? `Downloaded ${exportedType.toUpperCase()}`
            : label}
        </span>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
          {rows.length}
        </span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-slate-400 transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Export format options"
          className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-xl border border-slate-200/90 p-1.5 z-50 animate-dropdown origin-top-right"
        >
          <div className="px-3 py-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Download {rows.length} {rows.length === 1 ? 'record' : 'records'}
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={handleExportPDF}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-700 hover:bg-rose-50/70 hover:text-rose-700 transition-colors cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="font-semibold text-slate-900 group-hover:text-rose-700">
                Download as PDF
              </div>
              <div className="text-[11px] text-slate-500">
                Formatted report (.pdf)
              </div>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleExportCSV}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-700 hover:bg-emerald-50/70 hover:text-emerald-700 transition-colors cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <div className="font-semibold text-slate-900 group-hover:text-emerald-700">
                Download as CSV
              </div>
              <div className="text-[11px] text-slate-500">
                Excel spreadsheet (.csv)
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
