'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_THEME_ID,
  DEFAULT_BG_THEME_ID,
  THEME_STORAGE_KEY,
  BG_THEME_STORAGE_KEY,
  ResolvedThemePalette,
  ResolvedBackgroundTheme,
  applyThemeToDocument,
  applyBackgroundThemeToDocument,
  resolveThemePalette,
  resolveBackgroundTheme,
} from '@/lib/theme';

interface ThemeContextValue {
  themeId: string;
  palette: ResolvedThemePalette;
  bgThemeId: string;
  bgTheme: ResolvedBackgroundTheme;
  setTheme: (nextTheme: string) => void;
  setBackgroundTheme: (nextBgTheme: string) => void;
  resetTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  themeId: DEFAULT_THEME_ID,
  palette: resolveThemePalette(DEFAULT_THEME_ID),
  bgThemeId: DEFAULT_BG_THEME_ID,
  bgTheme: resolveBackgroundTheme(DEFAULT_BG_THEME_ID),
  setTheme: () => {},
  setBackgroundTheme: () => {},
  resetTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeId] = useState<string>(DEFAULT_THEME_ID);
  const [palette, setPalette] = useState<ResolvedThemePalette>(() =>
    resolveThemePalette(DEFAULT_THEME_ID)
  );
  const [bgThemeId, setBgThemeId] = useState<string>(DEFAULT_BG_THEME_ID);
  const [bgTheme, setBgTheme] = useState<ResolvedBackgroundTheme>(() =>
    resolveBackgroundTheme(DEFAULT_BG_THEME_ID)
  );

  useEffect(() => {
    try {
      const savedAccent = window.localStorage.getItem(THEME_STORAGE_KEY);
      const appliedAccent = applyThemeToDocument(savedAccent || DEFAULT_THEME_ID);
      setThemeId(appliedAccent.id);
      setPalette(appliedAccent);

      const savedBg = window.localStorage.getItem(BG_THEME_STORAGE_KEY);
      const appliedBg = applyBackgroundThemeToDocument(savedBg || DEFAULT_BG_THEME_ID);
      setBgThemeId(appliedBg.id);
      setBgTheme(appliedBg);
    } catch {
      const appliedAccent = applyThemeToDocument(DEFAULT_THEME_ID);
      setThemeId(appliedAccent.id);
      setPalette(appliedAccent);

      const appliedBg = applyBackgroundThemeToDocument(DEFAULT_BG_THEME_ID);
      setBgThemeId(appliedBg.id);
      setBgTheme(appliedBg);
    }
  }, []);

  const setTheme = useCallback((nextTheme: string) => {
    const applied = applyThemeToDocument(nextTheme);
    setThemeId(applied.id);
    setPalette(applied);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, applied.id);
    } catch {
      // ignore storage errors
    }
  }, []);

  const setBackgroundTheme = useCallback((nextBgTheme: string) => {
    const applied = applyBackgroundThemeToDocument(nextBgTheme);
    setBgThemeId(applied.id);
    setBgTheme(applied);
    try {
      window.localStorage.setItem(BG_THEME_STORAGE_KEY, applied.id);
    } catch {
      // ignore storage errors
    }
  }, []);

  const resetTheme = useCallback(() => {
    setTheme(DEFAULT_THEME_ID);
    setBackgroundTheme(DEFAULT_BG_THEME_ID);
  }, [setTheme, setBackgroundTheme]);

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        palette,
        bgThemeId,
        bgTheme,
        setTheme,
        setBackgroundTheme,
        resetTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeColor() {
  return useContext(ThemeContext);
}
