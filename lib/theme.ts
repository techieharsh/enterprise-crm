export interface ThemePreset {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  description: string;
}

export interface BackgroundThemePreset {
  id: string;
  name: string;
  bg: string;
  surface: string;
  surfaceMuted: string;
  chromeBg: string;
  isDark: boolean;
  description: string;
}

export const THEME_STORAGE_KEY = 'crm_theme_color';
export const BG_THEME_STORAGE_KEY = 'crm_theme_bg';
export const DEFAULT_THEME_ID = 'royal-blue';
export const DEFAULT_BG_THEME_ID = 'default-slate';

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'royal-blue',
    name: 'Royal Blue',
    primary: '#2563eb',
    secondary: '#4f46e5',
    description: 'Classic enterprise blue',
  },
  {
    id: 'emerald-teal',
    name: 'Emerald Teal',
    primary: '#059669',
    secondary: '#0d9488',
    description: 'Fresh healthcare & finance',
  },
  {
    id: 'violet-indigo',
    name: 'Violet Indigo',
    primary: '#7c3aed',
    secondary: '#4f46e5',
    description: 'Modern executive purple',
  },
  {
    id: 'ocean-cyan',
    name: 'Ocean Cyan',
    primary: '#0284c7',
    secondary: '#0891b2',
    description: 'Crisp sky & cyan',
  },
  {
    id: 'rose-crimson',
    name: 'Rose Crimson',
    primary: '#e11d48',
    secondary: '#db2777',
    description: 'Bold ruby accent',
  },
  {
    id: 'amber-gold',
    name: 'Amber Gold',
    primary: '#d97706',
    secondary: '#ea580c',
    description: 'Warm copper & amber',
  },
  {
    id: 'slate-charcoal',
    name: 'Slate Charcoal',
    primary: '#334155',
    secondary: '#0f172a',
    description: 'Minimal monochrome slate',
  },
];

export const BACKGROUND_PRESETS: BackgroundThemePreset[] = [
  {
    id: 'default-slate',
    name: 'Default Slate',
    bg: '#f8fafc',
    surface: '#ffffff',
    surfaceMuted: '#f1f5f9',
    chromeBg: 'rgba(255, 255, 255, 0.95)',
    isDark: false,
    description: 'Clean neutral workspace',
  },
  {
    id: 'cool-sky',
    name: 'Cool Sky',
    bg: '#eff6ff',
    surface: '#ffffff',
    surfaceMuted: '#e0f2fe',
    chromeBg: 'rgba(248, 251, 255, 0.96)',
    isDark: false,
    description: 'Soft blue canvas',
  },
  {
    id: 'mint-sage',
    name: 'Mint Sage',
    bg: '#ecfdf5',
    surface: '#ffffff',
    surfaceMuted: '#d1fae5',
    chromeBg: 'rgba(246, 254, 250, 0.96)',
    isDark: false,
    description: 'Fresh mint canvas',
  },
  {
    id: 'warm-cream',
    name: 'Warm Cream',
    bg: '#faf6ee',
    surface: '#fffdf9',
    surfaceMuted: '#f3ede0',
    chromeBg: 'rgba(255, 253, 248, 0.96)',
    isDark: false,
    description: 'Warm ivory paper',
  },
  {
    id: 'soft-lavender',
    name: 'Soft Lavender',
    bg: '#f5f3ff',
    surface: '#ffffff',
    surfaceMuted: '#ede9fe',
    chromeBg: 'rgba(251, 249, 255, 0.96)',
    isDark: false,
    description: 'Gentle violet canvas',
  },
  {
    id: 'rose-blush',
    name: 'Rose Blush',
    bg: '#fff1f2',
    surface: '#ffffff',
    surfaceMuted: '#ffe4e6',
    chromeBg: 'rgba(255, 248, 249, 0.96)',
    isDark: false,
    description: 'Soft rose canvas',
  },
  {
    id: 'midnight-dark',
    name: 'Midnight Dark',
    bg: '#0f172a',
    surface: '#1e293b',
    surfaceMuted: '#273549',
    chromeBg: '#162032',
    isDark: true,
    description: 'High-contrast dark mode',
  },
];

export interface ResolvedThemePalette {
  id: string;
  name: string;
  isCustom: boolean;
  primary: string;
  primaryHover: string;
  secondary: string;
  softBg: string;
  softBgStrong: string;
  softBorder: string;
  textDark: string;
  ring: string;
  glow: string;
  hsl: string;
}

export interface ResolvedBackgroundTheme {
  id: string;
  name: string;
  isCustom: boolean;
  bg: string;
  surface: string;
  surfaceMuted: string;
  chromeBg: string;
  isDark: boolean;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function isValidHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = clamp(weightB, 0, 1);
  return rgbToHex(
    a.r * (1 - w) + b.r * w,
    a.g * (1 - w) + b.g * w,
    a.b * (1 - w) + b.b * w
  );
}

function darkenHex(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const factor = 1 - clamp(amount, 0, 1);
  return rgbToHex(r * factor, g * factor, b * factor);
}

function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function hexToHslString(hex: string): string {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return `${(h * 360).toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%`;
}

export function resolveThemePalette(themeValue?: string | null): ResolvedThemePalette {
  const raw = (themeValue || DEFAULT_THEME_ID).trim();
  const preset = THEME_PRESETS.find((p) => p.id === raw);

  if (preset) {
    const { r, g, b } = hexToRgb(preset.primary);
    return {
      id: preset.id,
      name: preset.name,
      isCustom: false,
      primary: preset.primary,
      primaryHover: darkenHex(preset.primary, 0.14),
      secondary: preset.secondary,
      softBg: `rgba(${r}, ${g}, ${b}, 0.09)`,
      softBgStrong: `rgba(${r}, ${g}, ${b}, 0.16)`,
      softBorder: `rgba(${r}, ${g}, ${b}, 0.28)`,
      textDark: darkenHex(preset.primary, 0.16),
      ring: `rgba(${r}, ${g}, ${b}, 0.24)`,
      glow: `rgba(${r}, ${g}, ${b}, 0.28)`,
      hsl: hexToHslString(preset.primary),
    };
  }

  if (isValidHexColor(raw)) {
    const hex = raw.toLowerCase();
    const { r, g, b } = hexToRgb(hex);
    return {
      id: hex,
      name: 'Custom Color',
      isCustom: true,
      primary: hex,
      primaryHover: darkenHex(hex, 0.14),
      secondary: darkenHex(hex, 0.2),
      softBg: `rgba(${r}, ${g}, ${b}, 0.09)`,
      softBgStrong: `rgba(${r}, ${g}, ${b}, 0.16)`,
      softBorder: `rgba(${r}, ${g}, ${b}, 0.28)`,
      textDark: darkenHex(hex, 0.18),
      ring: `rgba(${r}, ${g}, ${b}, 0.24)`,
      glow: `rgba(${r}, ${g}, ${b}, 0.28)`,
      hsl: hexToHslString(hex),
    };
  }

  return resolveThemePalette(DEFAULT_THEME_ID);
}

export function resolveBackgroundTheme(bgValue?: string | null): ResolvedBackgroundTheme {
  const raw = (bgValue || DEFAULT_BG_THEME_ID).trim();
  const preset = BACKGROUND_PRESETS.find((p) => p.id === raw);

  if (preset) {
    return {
      id: preset.id,
      name: preset.name,
      isCustom: false,
      bg: preset.bg,
      surface: preset.surface,
      surfaceMuted: preset.surfaceMuted,
      chromeBg: preset.chromeBg,
      isDark: preset.isDark,
    };
  }

  if (isValidHexColor(raw)) {
    const hex = raw.toLowerCase();
    const isDark = getRelativeLuminance(hex) < 0.38;

    if (isDark) {
      return {
        id: hex,
        name: 'Custom Dark',
        isCustom: true,
        bg: hex,
        surface: mixHex(hex, '#ffffff', 0.08),
        surfaceMuted: mixHex(hex, '#ffffff', 0.14),
        chromeBg: mixHex(hex, '#ffffff', 0.05),
        isDark: true,
      };
    }

    return {
      id: hex,
      name: 'Custom Background',
      isCustom: true,
      bg: hex,
      surface: mixHex(hex, '#ffffff', 0.88),
      surfaceMuted: mixHex(hex, '#0f172a', 0.04),
      chromeBg: mixHex(hex, '#ffffff', 0.72),
      isDark: false,
    };
  }

  return resolveBackgroundTheme(DEFAULT_BG_THEME_ID);
}

export function applyThemeToDocument(themeValue?: string | null): ResolvedThemePalette {
  const palette = resolveThemePalette(themeValue);
  if (typeof document === 'undefined') return palette;

  const root = document.documentElement;
  root.style.setProperty('--crm-primary', palette.primary);
  root.style.setProperty('--crm-primary-hover', palette.primaryHover);
  root.style.setProperty('--crm-primary-secondary', palette.secondary);
  root.style.setProperty('--crm-primary-soft', palette.softBg);
  root.style.setProperty('--crm-primary-soft-strong', palette.softBgStrong);
  root.style.setProperty('--crm-primary-soft-border', palette.softBorder);
  root.style.setProperty('--crm-primary-text', palette.textDark);
  root.style.setProperty('--crm-primary-ring', palette.ring);
  root.style.setProperty('--crm-primary-glow', palette.glow);
  root.style.setProperty('--primary', palette.hsl);
  root.style.setProperty('--ring', palette.hsl);
  root.setAttribute('data-crm-theme', palette.id);
  root.setAttribute(
    'data-crm-theme-customized',
    palette.id !== DEFAULT_THEME_ID ? 'true' : 'false'
  );

  return palette;
}

export function applyBackgroundThemeToDocument(
  bgValue?: string | null
): ResolvedBackgroundTheme {
  const bgTheme = resolveBackgroundTheme(bgValue);
  if (typeof document === 'undefined') return bgTheme;

  const root = document.documentElement;
  root.style.setProperty('--crm-bg', bgTheme.bg);
  root.style.setProperty('--crm-surface', bgTheme.surface);
  root.style.setProperty('--crm-surface-muted', bgTheme.surfaceMuted);
  root.style.setProperty('--crm-chrome-bg', bgTheme.chromeBg);

  root.setAttribute('data-crm-bg', bgTheme.id);
  root.setAttribute(
    'data-crm-bg-customized',
    bgTheme.id !== DEFAULT_BG_THEME_ID ? 'true' : 'false'
  );
  root.setAttribute('data-crm-bg-dark', bgTheme.isDark ? 'true' : 'false');

  return bgTheme;
}
