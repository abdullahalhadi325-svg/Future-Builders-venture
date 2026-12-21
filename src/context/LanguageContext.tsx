import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Globe } from 'lucide-react';
import type { Language } from '../types/studio';
import { BrandMark } from '../components/BrandMark';

const LANG_STORAGE_KEY = 'fbv_lang';

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  showLanguageGate: boolean;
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

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [initialStored] = useState<Language | null>(() => readStoredLang());
  const [lang, setLangState] = useState<Language>(initialStored ?? 'en');
  const [showLanguageGate, setShowLanguageGate] = useState<boolean>(initialStored === null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    setShowLanguageGate(false);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota errors in private browsing modes
    }
  }, []);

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
      t,
    }),
    [lang, setLang, showLanguageGate, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}

      <AnimatePresence>
        {showLanguageGate && (
          <motion.div
            key="fbv-language-gate"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="language-gate-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/85 p-4 backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -8 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="obsidian-glass obsidian-glass-rim w-full max-w-lg rounded-2xl p-6 sm:p-8"
            >
              <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
                <div className="flex items-center gap-3">
                  <BrandMark size={34} />
                  <div>
                    <p className="font-display text-sm font-semibold tracking-tight text-[#F5F5F7]">
                      Future Builders Venture Studio (FBVS)
                    </p>
                    <p className="font-mono text-xs text-zinc-400">
                      Dhaka · Global AI Venture Studio
                    </p>
                  </div>
                </div>
                <span className="glass-icon-box" aria-hidden="true">
                  <Globe className="h-4 w-4" strokeWidth={1.5} />
                </span>
              </div>

              <div className="mt-6">
                <h2
                  id="language-gate-title"
                  className="font-display text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl"
                >
                  Choose your reading language
                </h2>
                <p className="mt-2 font-bangla text-sm leading-relaxed text-zinc-400">
                  আপনার পছন্দের ভাষা নির্বাচন করুন — সম্পূর্ণ সাইটটি নিজস্ব বাংলা ও ইংরেজিতে তৈরি।
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className="group flex flex-col justify-between rounded-xl border border-white/[0.09] bg-white/[0.02] p-5 text-left transition-colors duration-200 hover:border-[#C6FF00]/45 hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-zinc-400">BN</span>
                    <ArrowUpRight
                      className="h-4 w-4 text-zinc-500 transition-colors duration-200 group-hover:text-[#C6FF00]"
                      strokeWidth={1.5}
                    />
                  </div>
                  <div className="mt-6">
                    <span className="block font-bangla text-xl font-semibold text-[#F5F5F7]">
                      বাংলা
                    </span>
                    <span className="mt-1 block font-bangla text-xs leading-relaxed text-zinc-400">
                      মাতৃভাষায় পড়ুন
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className="group flex flex-col justify-between rounded-xl border border-[#C6FF00]/35 bg-[#C6FF00]/[0.05] p-5 text-left transition-colors duration-200 hover:border-[#C6FF00] hover:bg-[#C6FF00]/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF00]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#C6FF00]">EN</span>
                    <ArrowUpRight
                      className="h-4 w-4 text-[#C6FF00] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={1.5}
                    />
                  </div>
                  <div className="mt-6">
                    <span className="block font-display text-xl font-semibold text-[#F5F5F7]">
                      English
                    </span>
                    <span className="mt-1 block text-xs text-zinc-400">
                      Continue in English
                    </span>
                  </div>
                </button>
              </div>
            </motion.div>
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
