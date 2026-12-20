'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { TEMPLATE_CONFIG, normalizeThemeId } from '@/config/template.config';
import { getThemeSpec, type ThemeSpec } from '@/config/themes.config';
import type { ThemeId } from '@/lib/types';
import { LiveAtmosphere } from '@/components/themes/LiveAtmosphere';

interface ThemeContextValue {
  themeId: ThemeId;
  theme: ThemeSpec;
  customLogoUrl: string | null;
  selectedLanguageCode: string;
  setThemeId: (id: ThemeId) => void;
  setCustomLogoUrl: (url: string | null) => void;
  setSelectedLanguageCode: (code: string) => void;
}

const THEME_STORAGE_KEY = 'studysquad_theme_id_v1';
const LOGO_STORAGE_KEY = 'studysquad_custom_logo_v1';
const LANG_STORAGE_KEY = 'studysquad_lang_elective_v1';

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>(TEMPLATE_CONFIG.defaultThemeId);
  const [customLogoUrl, setCustomLogoState] = useState<string | null>(null);
  const [selectedLanguageCode, setSelectedLanguageState] = useState<string>('26LCA1003J');
  const [irisBurstKey, setIrisBurstKey] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active || typeof window === 'undefined') return;
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
      const savedLogo = window.localStorage.getItem(LOGO_STORAGE_KEY);
      const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (savedTheme) setThemeIdState(normalizeThemeId(savedTheme));
      if (savedLogo) setCustomLogoState(savedLogo);
      if (savedLang) setSelectedLanguageState(savedLang);
    });
    return () => {
      active = false;
    };
  }, []);

  const theme = getThemeSpec(themeId);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme.id;
    root.dataset.surface = theme.isLight ? 'paper' : 'night';
    root.style.setProperty('--bg-base', theme.bgBase);
    root.style.setProperty('--bg-mesh-1', theme.meshPrimary);
    root.style.setProperty('--bg-mesh-2', theme.meshSecondary);
    root.style.setProperty('--glass-bg', theme.glassBg);
    root.style.setProperty('--glass-border', theme.glassBorder);
    root.style.setProperty('--specular-top', theme.specularTop);
    root.style.setProperty('--card-radius', theme.cardRadius);
    root.style.setProperty('--card-clip', theme.cardClipPath);
    root.style.setProperty('--heading-italic', theme.headingItalic ? 'italic' : 'normal');
    root.style.setProperty('--heading-tracking', theme.headingTracking);
    root.style.setProperty('--accent-primary', theme.accentPrimary);
    root.style.setProperty('--accent-secondary', theme.accentSecondary);
    root.style.setProperty('--accent-fg', theme.accentTextOnPrimary);
    root.style.setProperty('--ring-focus', theme.ringFocus);
    root.style.setProperty('--ring-break', theme.ringBreak);
  }, [theme]);

  useEffect(() => {
    // The public site has its own palette; drop the app surface when leaving the app.
    return () => {
      const root = document.documentElement;
      delete root.dataset.surface;
      delete root.dataset.theme;
      root.style.removeProperty('--bg-base');
      root.style.removeProperty('--glass-bg');
      root.style.removeProperty('--glass-border');
    };
  }, []);

  function setThemeId(next: ThemeId) {
    const id = normalizeThemeId(next);
    setThemeIdState(id);
    setIrisBurstKey(Date.now());
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, id);
    }
  }

  function setCustomLogoUrl(url: string | null) {
    setCustomLogoState(url);
    if (typeof window !== 'undefined') {
      if (url) {
        window.localStorage.setItem(LOGO_STORAGE_KEY, url);
      } else {
        window.localStorage.removeItem(LOGO_STORAGE_KEY);
      }
    }
  }

  function setSelectedLanguageCode(code: string) {
    setSelectedLanguageState(code);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, code);
    }
  }

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        theme,
        customLogoUrl,
        selectedLanguageCode,
        setThemeId,
        setCustomLogoUrl,
        setSelectedLanguageCode,
      }}
    >
      <LiveAtmosphere theme={theme} />

      <AnimatePresence>
        {irisBurstKey !== null && (
          <motion.div
            key={irisBurstKey}
            aria-hidden="true"
            initial={{ opacity: 0.45, scale: 0.1 }}
            animate={{ opacity: 0, scale: 3.2 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            onAnimationComplete={() => setIrisBurstKey(null)}
            className="pointer-events-none fixed left-8 top-6 z-50 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
            style={{
              background: `radial-gradient(circle, ${theme.accentPrimary}66 0%, transparent 70%)`,
            }}
          />
        )}
      </AnimatePresence>

      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeStudio() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      themeId: TEMPLATE_CONFIG.defaultThemeId,
      theme: getThemeSpec(TEMPLATE_CONFIG.defaultThemeId),
      customLogoUrl: null,
      selectedLanguageCode: '26LCA1003J',
      setThemeId: () => undefined,
      setCustomLogoUrl: () => undefined,
      setSelectedLanguageCode: () => undefined,
    };
  }
  return ctx;
}
