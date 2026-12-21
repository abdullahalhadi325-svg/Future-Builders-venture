import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Globe, X } from 'lucide-react';
import type { Language } from '../types/studio';

const LANG_STORAGE_KEY = 'fbv_lang';

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  showLanguageGate: boolean;
  dismissLanguageGate: () => void;
  t: (en: string, bn: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function readStoredLang(): Language | null {
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'en' || stored === 'bn') {
      return stored;
    }
    return null;
  } catch {
    return null;
  }
}

function storeLang(next: Language): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors in private browsing modes
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isAdminRoute =
    location.pathname === '/admin' || location.pathname.startsWith('/admin/');
  const isBnRoute = location.pathname === '/bn' || location.pathname === '/bn/';

  const [initialStored] = useState<Language | null>(() => readStoredLang());
  const [lang, setLangState] = useState<Language>(
    initialStored ?? (isBnRoute ? 'bn' : 'en')
  );
  // Non-blocking banner, shown once until the visitor picks (or dismisses).
  // Never shown on /admin, and not needed on /bn where the language is clear.
  const [gateDismissed, setGateDismissed] = useState<boolean>(
    initialStored !== null || isBnRoute
  );
  const showLanguageGate = !gateDismissed && !isAdminRoute;

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    setGateDismissed(true);
    storeLang(next);
  }, []);

  const dismissLanguageGate = useCallback(() => {
    setGateDismissed(true);
    // Dismissing keeps the current language — remember it so the banner
    // does not come back on the next visit.
    storeLang(lang);
  }, [lang]);

  useEffect(() => {
    if (!showLanguageGate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissLanguageGate();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showLanguageGate, dismissLanguageGate]);

  const t = useCallback(
    (en: string, bn: string): string => {
      return lang === 'bn' ? bn : en;
    },
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      showLanguageGate,
      dismissLanguageGate,
      t,
    }),
    [lang, setLang, showLanguageGate, dismissLanguageGate, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}

      <AnimatePresence>
        {showLanguageGate && (
          <motion.div
            key="fbv-language-banner"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            role="region"
            aria-label="Choose your reading language"
            className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-xl sm:bottom-6"
          >
            <div className="obsidian-glass obsidian-glass-rim flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span className="glass-icon-box shrink-0" aria-hidden="true">
                  <Globe className="h-4 w-4" strokeWidth={1.5} />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold tracking-tight text-[#F5F5F7]">
                    Choose your reading language
                  </p>
                  <p className="mt-0.5 font-bangla text-xs leading-relaxed text-zinc-400">
                    আপনার পছন্দের ভাষা বেছে নিন — পুরো সাইট বাংলা ও English দুটোতেই আছে।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={dismissLanguageGate}
                  aria-label="Dismiss language choice"
                  className="glass-icon-box shrink-0 sm:hidden"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.03] px-4 py-2 font-bangla text-sm font-medium text-[#F5F5F7] transition-colors hover:border-[#C6FF00]/50 hover:text-[#C6FF00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00] sm:flex-none"
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-full bg-[#C6FF00] px-4 py-2 text-sm font-semibold text-[#050505] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00] sm:flex-none"
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={dismissLanguageGate}
                  aria-label="Dismiss language choice"
                  className="glass-icon-box hidden shrink-0 sm:inline-flex"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
