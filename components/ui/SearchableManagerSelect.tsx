'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, User, X, ShieldCheck, Briefcase } from 'lucide-react';

export interface ManagerOption {
  id: string;
  name: string;
  role?: string;
  email?: string;
}

interface SearchableManagerSelectProps {
  managers: ManagerOption[];
  value: string;
  onChange: (managerId: string) => void;
  label?: string;
  required?: boolean;
  placeholder?: string;
}

function formatRole(role?: string): string {
  if (!role) return '';
  return role
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function getInitials(name: string): string {
  if (!name) return 'PM';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

// Consistent subtle avatar color palette
const AVATAR_COLORS = [
  'bg-indigo-100 text-indigo-700 border-indigo-200',
  'bg-purple-100 text-purple-700 border-purple-200',
  'bg-blue-100 text-blue-700 border-blue-200',
  'bg-emerald-100 text-emerald-700 border-emerald-200',
  'bg-amber-100 text-amber-700 border-amber-200',
  'bg-rose-100 text-rose-700 border-rose-200',
];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const idx = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[idx];
}

export function SearchableManagerSelect({
  managers,
  value,
  onChange,
  label = 'Project Manager (PM)',
  required = false,
  placeholder = 'Search & select project manager...',
}: SearchableManagerSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedManager = managers.find((m) => m.id === value);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Auto-focus search input when opening
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const filteredManagers = managers.filter((m) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      (m.role && m.role.toLowerCase().includes(q)) ||
      (m.role && formatRole(m.role).toLowerCase().includes(q)) ||
      (m.email && m.email.toLowerCase().includes(q))
    );
  });

  const handleSelect = (managerId: string) => {
    onChange(managerId);
    setIsOpen(false);
    setSearchQuery('');
  };

  return (
    <div className="relative space-y-1 w-full" ref={containerRef}>
      {label && (
        <label className="block text-xs font-bold text-slate-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3 py-2 text-xs bg-slate-50 hover:bg-white border rounded-xl flex items-center justify-between text-left focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all cursor-pointer ${
          isOpen ? 'border-purple-500 bg-white ring-2 ring-purple-500/20' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2 truncate min-w-0 pr-1">
          {selectedManager ? (
            <>
              <div
                className={`w-5 h-5 rounded-md flex items-center justify-center font-black text-[10px] shrink-0 border ${getAvatarColor(
                  selectedManager.name
                )}`}
              >
                {getInitials(selectedManager.name)}
              </div>
              <div className="truncate">
                <span className="font-bold text-slate-900 block truncate leading-tight">
                  {selectedManager.name}
                </span>
                {selectedManager.role && (
                  <span className="text-[10px] text-purple-700 font-medium block leading-tight">
                    {formatRole(selectedManager.role)}
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5 text-slate-400">
              <User className="w-3.5 h-3.5" />
              <span className="truncate">{placeholder}</span>
            </div>
          )}
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
            isOpen ? 'rotate-180 text-purple-600' : ''
          }`}
        />
      </button>

      {/* Searchable Dropdown Popup */}
      {isOpen && (
        <div className="absolute left-0 right-0 sm:right-auto top-full mt-1.5 w-full sm:w-[320px] max-w-[calc(100vw-2.5rem)] bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden text-xs animate-in fade-in zoom-in-95 duration-100">
          {/* Live Search Input */}
          <div className="p-2.5 border-b border-slate-100 bg-slate-50/90 sticky top-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, role, or title..."
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/20 text-slate-800 font-medium placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 px-1 mt-1.5 font-semibold">
              <span>
                {filteredManagers.length} of {managers.length} team leads
              </span>
              <span className="text-purple-600 font-bold">Authorized PMs</span>
            </div>
          </div>

          {/* Manager Options List */}
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-50 p-1">
            {filteredManagers.length === 0 ? (
              <div className="py-6 px-4 text-center text-slate-400 text-xs">
                <User className="w-6 h-6 mx-auto text-slate-300 mb-1" />
                <p className="font-semibold text-slate-600">No managers found</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  No team members matching &ldquo;{searchQuery}&rdquo;
                </p>
              </div>
            ) : (
              filteredManagers.map((m) => {
                const isSelected = m.id === value;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelect(m.id)}
                    className={`w-full px-2.5 py-2 text-left rounded-xl flex items-center justify-between transition-colors cursor-pointer group ${
                      isSelected
                        ? 'bg-purple-50 text-purple-900 font-semibold'
                        : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-1">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                          isSelected
                            ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                            : getAvatarColor(m.name)
                        }`}
                      >
                        {getInitials(m.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 text-xs truncate">
                          {m.name}
                        </div>
                        {m.role && (
                          <div className="text-[10px] text-slate-500 truncate flex items-center gap-1">
                            <span
                              className={`font-semibold px-1.5 py-0.2 rounded ${
                                m.role === 'SUPER_ADMIN'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {formatRole(m.role)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="w-4 h-4 text-purple-600 shrink-0 ml-1" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export const SearchableStaffSelect = SearchableManagerSelect;

