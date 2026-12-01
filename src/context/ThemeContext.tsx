import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

const THEME_STORAGE_KEY = 'bolex_theme_mode';
const BUBBLE_APPEARANCE_STORAGE_KEY = 'bolex_bubble_appearance_v1';

export interface BubbleAppearanceSettings {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  bubbleBgLeft: string;
  bubbleTextLeft: string;
  bubbleBgRight: string;
  bubbleTextRight: string;
  applyFontGlobally: boolean;
}

export const DEFAULT_BUBBLE_APPEARANCE: BubbleAppearanceSettings = {
  fontFamily: "'Inter', system-ui, sans-serif",
  fontSize: 14,
  fontWeight: 400,
  bubbleBgLeft: '#1e1e2e',
  bubbleTextLeft: '#cdd6f4',
  bubbleBgRight: '#fbbf24',
  bubbleTextRight: '#0f172a',
  applyFontGlobally: false,
};

export interface FontOption {
  id: string;
  label: string;
  category: 'Sans' | 'Display' | 'Serif' | 'Mono' | 'System';
  value: string;
  previewClass: string;
  sample: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'inter',
    label: 'Inter',
    category: 'Sans',
    value: "'Inter', system-ui, sans-serif",
    previewClass: 'font-preview-inter',
    sample: 'Clean, neutral UI typography',
  },
  {
    id: 'jakarta',
    label: 'Plus Jakarta Sans',
    category: 'Sans',
    value: "'Plus Jakarta Sans', system-ui, sans-serif",
    previewClass: 'font-preview-jakarta',
    sample: 'Modern geometric readability',
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    category: 'Sans',
    value: "'DM Sans', system-ui, sans-serif",
    previewClass: 'font-preview-dm-sans',
    sample: 'Crisp, low-contrast clarity',
  },
  {
    id: 'space',
    label: 'Space Grotesk',
    category: 'Display',
    value: "'Space Grotesk', system-ui, sans-serif",
    previewClass: 'font-preview-space',
    sample: 'Technical studio character',
  },
  {
    id: 'merriweather',
    label: 'Merriweather',
    category: 'Serif',
    value: "'Merriweather', Georgia, serif",
    previewClass: 'font-preview-merriweather',
    sample: 'Editorial long-form reading',
  },
  {
    id: 'lora',
    label: 'Lora',
    category: 'Serif',
    value: "'Lora', Georgia, serif",
    previewClass: 'font-preview-lora',
    sample: 'Warm contemporary serif',
  },
  {
    id: 'jetbrains',
    label: 'JetBrains Mono',
    category: 'Mono',
    value: "'JetBrains Mono', monospace",
    previewClass: 'font-preview-jetbrains',
    sample: 'Code-first fixed width',
  },
  {
    id: 'fira',
    label: 'Fira Code',
    category: 'Mono',
    value: "'Fira Code', monospace",
    previewClass: 'font-preview-fira',
    sample: 'Developer terminal precision',
  },
  {
    id: 'system',
    label: 'System UI',
    category: 'System',
    value: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    previewClass: 'font-preview-system',
    sample: 'Native OS interface font',
  },
];

export interface BubbleColorPreset {
  id: string;
  name: string;
  description: string;
  bubbleBgLeft: string;
  bubbleTextLeft: string;
  bubbleBgRight: string;
  bubbleTextRight: string;
}

export const BUBBLE_COLOR_PRESETS: BubbleColorPreset[] = [
  {
    id: 'amber-midnight',
    name: 'Amber & Midnight',
    description: 'Catppuccin left bubble with amber gold user bubble',
    bubbleBgLeft: '#1e1e2e',
    bubbleTextLeft: '#cdd6f4',
    bubbleBgRight: '#fbbf24',
    bubbleTextRight: '#0f172a',
  },
  {
    id: 'obsidian-minimal',
    name: 'Obsidian Minimal',
    description: 'Classic dark neutral bubbles for low-glare sessions',
    bubbleBgLeft: '#171717',
    bubbleTextLeft: '#f5f5f5',
    bubbleBgRight: '#262626',
    bubbleTextRight: '#fafafa',
  },
  {
    id: 'emerald-terminal',
    name: 'Emerald Terminal',
    description: 'Deep slate assistant with crisp mint user accent',
    bubbleBgLeft: '#0f172a',
    bubbleTextLeft: '#e2e8f0',
    bubbleBgRight: '#10b981',
    bubbleTextRight: '#022c22',
  },
  {
    id: 'royal-indigo',
    name: 'Royal Indigo',
    description: 'Night-sky assistant bubble with violet user bubble',
    bubbleBgLeft: '#18182b',
    bubbleTextLeft: '#e0e7ff',
    bubbleBgRight: '#6366f1',
    bubbleTextRight: '#ffffff',
  },
  {
    id: 'daylight-paper',
    name: 'Daylight Paper',
    description: 'High-contrast light bubbles for bright environments',
    bubbleBgLeft: '#f1f5f9',
    bubbleTextLeft: '#0f172a',
    bubbleBgRight: '#1e293b',
    bubbleTextRight: '#f8fafc',
  },
];

interface ThemeContextType {
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  systemPreference: ResolvedTheme;
  showLightWarning: boolean;
  dismissLightWarning: () => void;
  bubbleAppearance: BubbleAppearanceSettings;
  updateBubbleAppearance: (partial: Partial<BubbleAppearanceSettings>) => void;
  resetBubbleAppearance: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function getSystemThemePreference(): ResolvedTheme {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'dark';
}

function loadSavedBubbleAppearance(): BubbleAppearanceSettings {
  try {
    const raw = localStorage.getItem(BUBBLE_APPEARANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_BUBBLE_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<BubbleAppearanceSettings>;
    return {
      fontFamily: typeof parsed.fontFamily === 'string' && parsed.fontFamily.trim()
        ? parsed.fontFamily
        : DEFAULT_BUBBLE_APPEARANCE.fontFamily,
      fontSize: typeof parsed.fontSize === 'number' && parsed.fontSize >= 11 && parsed.fontSize <= 24
        ? parsed.fontSize
        : DEFAULT_BUBBLE_APPEARANCE.fontSize,
      fontWeight: typeof parsed.fontWeight === 'number' && parsed.fontWeight >= 300 && parsed.fontWeight <= 700
        ? parsed.fontWeight
        : DEFAULT_BUBBLE_APPEARANCE.fontWeight,
      bubbleBgLeft: typeof parsed.bubbleBgLeft === 'string' && parsed.bubbleBgLeft.trim()
        ? parsed.bubbleBgLeft
        : DEFAULT_BUBBLE_APPEARANCE.bubbleBgLeft,
      bubbleTextLeft: typeof parsed.bubbleTextLeft === 'string' && parsed.bubbleTextLeft.trim()
        ? parsed.bubbleTextLeft
        : DEFAULT_BUBBLE_APPEARANCE.bubbleTextLeft,
      bubbleBgRight: typeof parsed.bubbleBgRight === 'string' && parsed.bubbleBgRight.trim()
        ? parsed.bubbleBgRight
        : DEFAULT_BUBBLE_APPEARANCE.bubbleBgRight,
      bubbleTextRight: typeof parsed.bubbleTextRight === 'string' && parsed.bubbleTextRight.trim()
        ? parsed.bubbleTextRight
        : DEFAULT_BUBBLE_APPEARANCE.bubbleTextRight,
      applyFontGlobally: typeof parsed.applyFontGlobally === 'boolean'
        ? parsed.applyFontGlobally
        : DEFAULT_BUBBLE_APPEARANCE.applyFontGlobally,
    };
  } catch {
    return DEFAULT_BUBBLE_APPEARANCE;
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light' || saved === 'system') {
        return saved;
      }
    } catch {
      // ignore
    }
    // Default to dark mode for normal obsidian aesthetic and optimal eye comfort
    return 'dark';
  });

  const [bubbleAppearance, setBubbleAppearance] = useState<BubbleAppearanceSettings>(() =>
    loadSavedBubbleAppearance()
  );

  const [systemPreference, setSystemPreference] = useState<ResolvedTheme>(() => getSystemThemePreference());
  const [showLightWarning, setShowLightWarning] = useState<boolean>(false);

  const resolvedTheme: ResolvedTheme = themeMode === 'system' ? systemPreference : themeMode;

  // Listen for OS system theme changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
      const newPref: ResolvedTheme = e.matches ? 'dark' : 'light';
      setSystemPreference(newPref);
    };

    // Initial check
    handleChange(mediaQuery);

    try {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } catch {
      // Fallback for older browsers
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }
  }, []);

  // Apply theme to DOM (html class and data-theme attribute)
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(resolvedTheme);
    root.setAttribute('data-theme', resolvedTheme);
    root.style.colorScheme = resolvedTheme;

    const body = document.body;
    if (body) {
      if (resolvedTheme === 'light') {
        body.classList.remove('bg-neutral-900', 'text-neutral-100');
        body.classList.add('bg-slate-50', 'text-slate-900');
      } else {
        body.classList.remove('bg-slate-50', 'text-slate-900');
        body.classList.add('bg-neutral-900', 'text-neutral-100');
      }
    }
  }, [resolvedTheme]);

  // Sync CSS custom properties on :root whenever bubbleAppearance updates
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    root.style.setProperty('--bubble-font-family', bubbleAppearance.fontFamily);
    root.style.setProperty('--bubble-font-size', `${bubbleAppearance.fontSize}px`);
    root.style.setProperty('--bubble-font-weight', String(bubbleAppearance.fontWeight));
    root.style.setProperty('--bubble-bg-left', bubbleAppearance.bubbleBgLeft);
    root.style.setProperty('--bubble-text-left', bubbleAppearance.bubbleTextLeft);
    root.style.setProperty('--bubble-bg-right', bubbleAppearance.bubbleBgRight);
    root.style.setProperty('--bubble-text-right', bubbleAppearance.bubbleTextRight);
    root.setAttribute('data-global-font', bubbleAppearance.applyFontGlobally ? 'true' : 'false');

    try {
      localStorage.setItem(BUBBLE_APPEARANCE_STORAGE_KEY, JSON.stringify(bubbleAppearance));
    } catch {
      // ignore storage errors
    }
  }, [bubbleAppearance]);

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    if (mode === 'light' || (mode === 'system' && systemPreference === 'light')) {
      setShowLightWarning(true);
    } else {
      setShowLightWarning(false);
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => {
    if (resolvedTheme === 'dark') {
      setThemeMode('light');
    } else {
      setThemeMode('dark');
    }
  };

  const dismissLightWarning = () => {
    setShowLightWarning(false);
  };

  const updateBubbleAppearance = (partial: Partial<BubbleAppearanceSettings>) => {
    setBubbleAppearance((prev) => ({
      ...prev,
      ...partial,
    }));
  };

  const resetBubbleAppearance = () => {
    setBubbleAppearance(DEFAULT_BUBBLE_APPEARANCE);
  };

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        resolvedTheme,
        setThemeMode,
        toggleTheme,
        systemPreference,
        showLightWarning,
        dismissLightWarning,
        bubbleAppearance,
        updateBubbleAppearance,
        resetBubbleAppearance,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
