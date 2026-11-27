'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, Briefcase, CheckSquare, X } from 'lucide-react';

export interface TaskOption {
  id: string;
  title: string;
  projectName: string;
  clientName?: string;
}

interface SearchableTaskSelectProps {
  tasks: TaskOption[];
  value: string;
  onChange: (taskId: string) => void;
  label?: string;
  required?: boolean;
}

export function SearchableTaskSelect({
  tasks,
  value,
  onChange,
  label = 'Project & Task',
  required = false,
}: SearchableTaskSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedTask = tasks.find((t) => t.id === value);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto-focus search input when opening
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const filteredTasks = tasks.filter((t) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.projectName.toLowerCase().includes(q) ||
      (t.clientName && t.clientName.toLowerCase().includes(q))
    );
  });

  const handleSelect = (taskId: string) => {
    onChange(taskId);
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

      {/* Main Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3 py-2.5 bg-slate-50 border rounded-xl text-left flex items-center justify-between transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
          isOpen ? 'border-blue-500 bg-white ring-2 ring-blue-500/20' : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 pr-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-3.5 h-3.5" />
          </div>
          {selectedTask ? (
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">
                {selectedTask.projectName}
              </div>
              <div className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                <CheckSquare className="w-3 h-3 text-slate-400 flex-shrink-0" />
                <span className="truncate">{selectedTask.title}</span>
              </div>
            </div>
          ) : (
            <span className="text-xs text-slate-400">Select project & deliverable task...</span>
          )}
        </div>

        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform flex-shrink-0 ${
            isOpen ? 'rotate-180 text-blue-600' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu Popup - Contained cleanly inside parent boundaries */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          {/* Search Box */}
          <div className="p-2 border-b border-slate-100 bg-slate-50/50">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by project, client, or task name..."
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 text-slate-800 placeholder-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Options List with Max Height */}
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 p-1">
            {filteredTasks.length > 0 ? (
              filteredTasks.map((task) => {
                const isSelected = task.id === value;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => handleSelect(task.id)}
                    className={`w-full px-3 py-2 text-left rounded-lg flex items-center justify-between transition-colors cursor-pointer group ${
                      isSelected ? 'bg-blue-50 text-blue-900 font-medium' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-xs font-bold text-slate-900 truncate group-hover:text-blue-700">
                        {task.projectName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5 flex items-center gap-1">
                        <CheckSquare className="w-3 h-3 text-slate-400 flex-shrink-0" />
                        <span className="truncate">{task.title}</span>
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="w-4 h-4 text-blue-600 flex-shrink-0 ml-2" />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">
                No matching projects or tasks found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
