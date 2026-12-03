'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Palette, Check, RotateCcw, Sun, Moon } from 'lucide-react';
import {
  THEME_PRESETS,
  BACKGROUND_PRESETS,
  DEFAULT_THEME_ID,
  DEFAULT_BG_THEME_ID,
  isValidHexColor,
} from '@/lib/theme';
import { useThemeColor } from '@/components/theme/ThemeProvider';
import { cn } from '@/lib/utils';

interface ThemeColorPickerProps {
  variant?: 'light' | 'dark';
}

export function ThemeColorPicker({ variant = 'light' }: ThemeColorPickerProps) {
  const {
    themeId,
    palette,
    bgThemeId,
    bgTheme,
    setTheme,
    setBackgroundTheme,
    resetTheme,
  } = useThemeColor();

  const [open, setOpen] = useState(false);
  const [hexDraft, setHexDraft] = useState(palette.primary);
  const [bgHexDraft, setBgHexDraft] = useState(bgTheme.bg);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHexDraft(palette.primary);
  }, [palette.primary]);

  useEffect(() => {
    setBgHexDraft(bgTheme.bg);
  }, [bgTheme.bg]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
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

  const handleHexInputChange = (raw: string) => {
    setHexDraft(raw);
    if (isValidHexColor(raw)) {
      setTheme(raw);
    }
  };

  const handleBgHexInputChange = (raw: string) => {
    setBgHexDraft(raw);
    if (isValidHexColor(raw)) {
      setBackgroundTheme(raw);
    }
  };

  const isDarkHeader = variant === 'dark';
  const hasCustomizations =
    themeId !== DEFAULT_THEME_ID || bgThemeId !== DEFAULT_BG_THEME_ID;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Theme color"
        aria-expanded={open}
        aria-haspopup="dialog"
        title={`Theme: ${palette.name} · Background: ${bgTheme.name}`}
        className={cn(
          'flex items-center gap-1.5 px-2.5 py-2 rounded-xl transition-all cursor-pointer active:scale-[0.98] border',
          isDarkHeader
            ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
            : 'bg-white hover:bg-slate-100 border-slate-200/80 text-slate-600 hover:text-slate-900'
        )}
      >
        <Palette className="w-4 h-4 shrink-0" />
        <span className="flex items-center -space-x-1">
          <span
            className="w-3 h-3 rounded-full ring-1 ring-black/15 shrink-0 transition-colors"
            style={{ backgroundColor: palette.primary }}
            aria-hidden="true"
          />
          <span
            className="w-3 h-3 rounded-full ring-1 ring-black/15 shrink-0 transition-colors"
            style={{ backgroundColor: bgTheme.bg }}
            aria-hidden="true"
          />
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Theme color selector"
          className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] max-h-[82vh] overflow-y-auto bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-200 p-3.5 z-50 animate-dropdown origin-top-right space-y-3.5"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <div className="text-xs font-bold text-slate-900">CRM Theme &amp; Background</div>
              <div className="text-[11px] text-slate-500">
                {palette.name} · {bgTheme.name}
              </div>
            </div>
            {hasCustomizations && (
              <button
                type="button"
                onClick={() => resetTheme()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200/80 px-2 py-1 rounded-lg transition-colors cursor-pointer"
                title="Reset to default theme & background"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>

          {/* Section 1: Accent Theme Color */}
          <div className="space-y-2">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Accent Color
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {THEME_PRESETS.map((preset) => {
                const isSelected = themeId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setTheme(preset.id)}
                    aria-label={preset.name}
                    aria-pressed={isSelected}
                    title={preset.name}
                    className={cn(
                      'w-8 h-8 rounded-xl flex items-center justify-center transition-transform hover:scale-105 cursor-pointer ring-1 ring-black/10',
                      isSelected && 'ring-2 ring-offset-2 ring-slate-900 scale-105'
                    )}
                    style={{
                      background: `linear-gradient(135deg, ${preset.primary}, ${preset.secondary})`,
                    }}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                id="custom-theme-color-input"
                type="color"
                aria-label="Pick custom theme color"
                value={isValidHexColor(hexDraft) ? hexDraft : palette.primary}
                onChange={(e) => setTheme(e.target.value)}
                className="w-8 h-7 p-0.5 rounded-lg border border-slate-200 bg-white cursor-pointer shrink-0"
              />
              <input
                type="text"
                aria-label="Custom theme hex code"
                value={hexDraft}
                onChange={(e) => handleHexInputChange(e.target.value)}
                placeholder="#2563eb"
                maxLength={7}
                className="flex-1 px-2.5 py-1 text-xs font-mono uppercase bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>
          </div>

          {/* Section 2: CRM Background Color */}
          <div className="pt-2.5 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Background Color
              </span>
              <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1">
                {bgTheme.isDark ? (
                  <>
                    <Moon className="w-3 h-3" /> Dark
                  </>
                ) : (
                  <>
                    <Sun className="w-3 h-3" /> Light
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1">
              {BACKGROUND_PRESETS.map((bgPreset) => {
                const isSelected = bgThemeId === bgPreset.id;
                return (
                  <button
                    key={bgPreset.id}
                    type="button"
                    onClick={() => setBackgroundTheme(bgPreset.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      'w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left transition-all cursor-pointer',
                      isSelected
                        ? 'bg-slate-100 ring-1 ring-slate-300'
                        : 'hover:bg-slate-50'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-5 h-5 rounded-lg shrink-0 shadow-2xs ring-1 ring-black/15 flex items-center justify-center"
                        style={{ backgroundColor: bgPreset.bg }}
                      >
                        <span
                          className="w-2 h-2 rounded-full ring-1 ring-black/10"
                          style={{ backgroundColor: bgPreset.surface }}
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {bgPreset.name}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {bgPreset.description}
                        </div>
                      </div>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-slate-900 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="pt-1">
              <label
                htmlFor="custom-bg-color-input"
                className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1"
              >
                Custom Background Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="custom-bg-color-input"
                  type="color"
                  aria-label="Pick custom background color"
                  value={isValidHexColor(bgHexDraft) ? bgHexDraft : bgTheme.bg}
                  onChange={(e) => setBackgroundTheme(e.target.value)}
                  className="w-8 h-7 p-0.5 rounded-lg border border-slate-200 bg-white cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  aria-label="Custom background hex code"
                  value={bgHexDraft}
                  onChange={(e) => handleBgHexInputChange(e.target.value)}
                  placeholder="#f8fafc"
                  maxLength={7}
                  className="flex-1 px-2.5 py-1 text-xs font-mono uppercase bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-300"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
